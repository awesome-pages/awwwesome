/** Icons of websites, downloaded once so that visitors do not ask for them. */

import { noPictures } from './pictures';

export interface Favicon {
	/** Where it is served, relative to the page */
	path: string;
	content: Uint8Array;
}

const TIMEOUT = 8000;
const MAX_BYTES = 200_000;
const AT_ONCE = 24;

/** The type comes from the content, and SVG is left out: it can have scripts. */
export function extensionOf(content: Uint8Array): string | undefined {
	const start = String.fromCharCode(...content.subarray(0, 12));
	if (start.startsWith('\x89PNG')) return 'png';
	if (start.startsWith('\0\0\x01\0')) return 'ico';
	if (start.startsWith('GIF8')) return 'gif';
	if (start.startsWith('\xff\xd8\xff')) return 'jpg';
	if (start.startsWith('RIFF') && start.endsWith('WEBP')) return 'webp';
	return undefined;
}

export const attribute = (tag: string, name: string) => {
	const match = tag.match(
		new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'),
	);
	return (match?.[1] ?? match?.[2] ?? match?.[3])?.replaceAll('&amp;', '&');
};

/** Addresses that a page gives for its icon, the best ones first. */
export function iconsOf(page: string, address: string): string[] {
	const found = (page.match(/<link\s[^>]*>/gi) ?? []).flatMap((tag) => {
		const rel = attribute(tag, 'rel')?.toLowerCase().split(/\s+/) ?? [];
		const href = attribute(tag, 'href');
		const isTouch = rel.includes('apple-touch-icon');
		if (!href || (!rel.includes('icon') && !isTouch)) return [];
		if (!URL.canParse(href, address)) return [];
		const { protocol, href: url } = new URL(href, address);
		if (!/^https?:$/.test(protocol)) return [];
		const size = Number.parseInt(attribute(tag, 'sizes') ?? '', 10);
		return [{ url, size: size || (isTouch ? 180 : 16) }];
	});
	// The tile shows 24 pixels, or 48 in the sharpest screens
	const distance = ({ size }: { size: number }) =>
		size >= 48 ? size - 48 : 1000 - size;
	return [
		...found.sort((a, b) => distance(a) - distance(b)).map(({ url }) => url),
		new URL('/favicon.ico', address).href,
	];
}

export const request = async (url: string) => {
	const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
	if (!response.ok) throw new Error(`${url}: ${response.status}`);
	return response;
};

async function findFavicon(
	/** A host, or the owner of a repository as in "github.com/owner" */
	host: string,
	address: string,
): Promise<Favicon | undefined> {
	const isOwner = host.startsWith('github.com/');
	const candidates = isOwner
		? [`${address}.png?size=64`]
		: await request(address)
				.then(async (page) => iconsOf(await page.text(), page.url || address))
				.catch(() => [new URL('/favicon.ico', address).href]);
	for (const url of new Set(candidates.slice(0, 4))) {
		try {
			const content = new Uint8Array(await (await request(url)).arrayBuffer());
			const extension = extensionOf(content);
			if (extension && content.length <= MAX_BYTES) {
				const name = host.replace(/[^a-z0-9.-]/gi, '_');
				return { path: `favicons/${name}.${extension}`, content };
			}
		} catch {
			// Another address may answer. Without any, the tile shows initials
		}
	}
	return undefined;
}

// First parts of an address of GitHub that are not somebody's name
const PAGES =
	/^(?:about|apps|collections|enterprise|explore|features|login|marketplace|orgs|search|settings|site|sponsors|topics|trending)$/i;

/** Who made it: in GitHub, a person or an organization. Elsewhere, the website. */
export function makerOf(url: string): { name: string; address: string } {
	const { hostname, pathname, origin } = new URL(url);
	const host = hostname.replace(/^www\./, '');
	// Names of GitHub ignore the case
	const owner = pathname.split('/')[1]?.toLowerCase();
	return host === 'github.com' && owner && !PAGES.test(owner)
		? {
				name: `github.com/${owner}`,
				address: `${origin}/${owner}`,
			}
		: { name: host, address: `${origin}/` };
}

/** One for each website or owner, by the address of the link. */
export async function downloadFavicons(
	items: { url: string }[],
	pictures = noPictures(),
): Promise<Map<string, Favicon>> {
	const links = items
		.filter(({ url }) => /^https?:/i.test(url))
		.map(({ url }) => ({ url, ...makerOf(url) }));
	const waiting = [
		...new Map(links.map(({ name, address }) => [name, address])),
	];
	const favicons = new Map<string, Favicon>();
	const work = async () => {
		for (let next = waiting.shift(); next; next = waiting.shift()) {
			const [name, address] = next;
			const favicon = await pictures.get('icons', name, () =>
				findFavicon(name, address),
			);
			if (favicon) favicons.set(name, favicon);
		}
	};
	await Promise.all(Array.from({ length: AT_ONCE }, work));
	return new Map(
		links.flatMap(({ url, name }) => {
			const favicon = favicons.get(name);
			return favicon ? [[url, favicon] as const] : [];
		}),
	);
}
