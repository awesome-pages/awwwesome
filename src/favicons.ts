/** Icons of websites, downloaded once so that visitors do not ask for them. */

export interface Favicon {
	/** Where it is served, relative to the page */
	path: string;
	content: Uint8Array;
}

const TIMEOUT = 8000;
const MAX_BYTES = 200_000;
const AT_ONCE = 8;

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

const attribute = (tag: string, name: string) => {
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

const request = async (url: string) => {
	const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
	if (!response.ok) throw new Error(`${url}: ${response.status}`);
	return response;
};

async function findFavicon(
	host: string,
	address: string,
): Promise<Favicon | undefined> {
	const candidates = await request(address)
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

/** One for each website of the list, by host. The ones that fail are left out. */
export async function downloadFavicons(
	items: { host: string; url: string }[],
): Promise<Map<string, Favicon>> {
	const pages = new Map(
		items
			.filter(({ url }) => /^https?:/i.test(url))
			.map(({ host, url }) => [host, new URL('/', url).href]),
	);
	const waiting = [...pages];
	const favicons = new Map<string, Favicon>();
	const work = async () => {
		for (let next = waiting.shift(); next; next = waiting.shift()) {
			const [host, address] = next;
			const favicon = await findFavicon(host, address);
			if (favicon) favicons.set(host, favicon);
		}
	};
	await Promise.all(Array.from({ length: AT_ONCE }, work));
	return favicons;
}
