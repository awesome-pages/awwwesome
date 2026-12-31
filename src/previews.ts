/** Preview images of links (og:image), downloaded so that visitors do not ask
 * other websites for them. */
import { createHash } from 'node:crypto';
import { attribute, extensionOf, request } from './favicons';
import { noPictures } from './pictures';
import type { Preview } from './themes/theme';

export interface PreviewFile extends Preview {
	/** Address of the image */
	origin?: string;
	content: Uint8Array;
}

const MAX_BYTES = 500_000;
const MIN_WIDTH = 400;
const AT_ONCE = 8;
// GitHub draws the same card for every repository without an image of its own
const AUTOMATIC = ['opengraph.githubassets.com'];

interface Size {
	width: number;
	height: number;
}

/** Of a PNG, JPEG or WebP picture. It is written in its first bytes. */
export function sizeOf(content: Uint8Array): Size | undefined {
	const view = new DataView(
		content.buffer,
		content.byteOffset,
		content.byteLength,
	);
	try {
		switch (extensionOf(content)) {
			case 'png':
				return { width: view.getUint32(16), height: view.getUint32(20) };
			case 'jpg':
				return sizeOfJpeg(view);
			case 'webp':
				return sizeOfWebp(view);
		}
	} catch {
		// The file ends before its size
	}
	return undefined;
}

function sizeOfJpeg(view: DataView): Size | undefined {
	for (let at = 2; view.getUint8(at) === 0xff; ) {
		const marker = view.getUint8(at + 1);
		// Any start of frame. The other three in the range are tables
		const isFrame = marker >= 0xc0 && marker <= 0xcf;
		if (isFrame && ![0xc4, 0xc8, 0xcc].includes(marker)) {
			return { width: view.getUint16(at + 7), height: view.getUint16(at + 5) };
		}
		at += 2 + view.getUint16(at + 2);
	}
	return undefined;
}

function sizeOfWebp(view: DataView): Size | undefined {
	const little = true;
	switch (view.getUint32(12)) {
		case 0x56503820: // "VP8 "
			return {
				width: view.getUint16(26, little) & 0x3fff,
				height: view.getUint16(28, little) & 0x3fff,
			};
		case 0x5650384c: {
			// "VP8L"
			const bits = view.getUint32(21, little);
			return {
				width: (bits & 0x3fff) + 1,
				height: ((bits >>> 14) & 0x3fff) + 1,
			};
		}
		case 0x56503858: // "VP8X"
			return {
				width: (view.getUint32(24, little) & 0xffffff) + 1,
				height: (view.getUint32(26, little) >>> 8) + 1,
			};
	}
	return undefined;
}

/** The image that a page gives for its previews. */
export function previewOf(page: string, address: string): string | undefined {
	for (const tag of page.match(/<meta\s[^>]*>/gi) ?? []) {
		const name = attribute(tag, 'property') ?? attribute(tag, 'name');
		if (name?.toLowerCase() !== 'og:image') continue;
		const content = attribute(tag, 'content')?.trim();
		if (!content || !URL.canParse(content, address)) continue;
		const { protocol, hostname, href } = new URL(content, address);
		if (!/^https?:$/.test(protocol) || AUTOMATIC.includes(hostname)) continue;
		return href;
	}
	return undefined;
}

/** A logo or a banner would not look like a preview. */
const isWide = ({ width, height }: Size) =>
	width >= MIN_WIDTH && width / height >= 1.2 && width / height <= 2.6;

async function findPreview(
	url: string,
	seen: Set<string>,
): Promise<PreviewFile | undefined> {
	try {
		const page = await request(url);
		const image = previewOf(await page.text(), page.url || url);
		// Pages of one website often have the same image, which says nothing twice
		if (!image || seen.has(image)) return undefined;
		seen.add(image);
		const response = await request(image);
		if (Number(response.headers.get('content-length')) > MAX_BYTES) {
			await response.body?.cancel();
			return undefined;
		}
		const content = new Uint8Array(await response.arrayBuffer());
		const size = sizeOf(content);
		if (!size || !isWide(size) || content.length > MAX_BYTES) return undefined;
		const name = createHash('sha256').update(url).digest('hex').slice(0, 12);
		return {
			path: `images/${name}.${extensionOf(content)}`,
			...size,
			origin: image,
			content,
		};
	} catch {
		return undefined;
	}
}

/** First the ones that are evenly apart, then the others, if those have none. */
export function spread<T>(list: T[], amount: number): T[] {
	if (amount >= list.length) return list;
	const chosen = new Set(
		Array.from({ length: amount }, (_, index) =>
			Math.floor((index * list.length) / amount),
		),
	);
	return [
		...list.filter((_, index) => chosen.has(index)),
		...list.filter((_, index) => !chosen.has(index)),
	];
}

/** Up to an amount for each group of addresses, by address. */
export async function downloadPreviews(
	groups: string[][],
	amount: number,
	pictures = noPictures(),
): Promise<Map<string, PreviewFile>> {
	const previews = new Map<string, PreviewFile>();
	const seen = new Set<string>();
	const waiting = [...groups];
	const work = async () => {
		for (let group = waiting.shift(); group; group = waiting.shift()) {
			const urls = spread(
				[...new Set(group)].filter((url) => /^https?:/i.test(url)),
				amount,
			);
			let missing = amount;
			while (missing > 0 && urls.length > 0) {
				// No more at once than what is missing, or some would be for nothing
				const batch = urls.splice(0, Math.min(missing, AT_ONCE));
				await Promise.all(
					batch.map(async (url) => {
						const found = await pictures.get('images', url, () =>
							findPreview(url, seen),
						);
						const { width, height } = found ?? {};
						if (!found || !width || !height) return;
						if (found.origin) seen.add(found.origin);
						previews.set(url, { ...found, width, height });
						missing--;
					}),
				);
			}
		}
	};
	await Promise.all(Array.from({ length: AT_ONCE }, work));
	return previews;
}
