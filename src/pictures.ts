/** Icons and images that the last build found. They are read from the site that
 * is online, so that only what is new or old is asked to other websites. */
import { createHash } from 'node:crypto';
import { extensionOf } from './favicons';

/** Beside the page, with where each picture came from and when */
export const PICTURES_FILE = 'pictures.json';

export interface Picture {
	/** Where it is served, relative to the page */
	path: string;
	width?: number;
	height?: number;
	/** Its original address, when two links can have the same one */
	origin?: string;
}

/** Without a path, nothing was found that day */
type Entry = Partial<Picture> & { date: string };
type Kind = 'icons' | 'images';
type Entries = Record<Kind, Record<string, Entry>>;

export type Found = Picture & { content: Uint8Array };

export interface Pictures {
	/** The one of the last build or, if it is missing or old, what is found now */
	get(
		kind: Kind,
		key: string,
		find: () => Promise<Found | undefined>,
	): Promise<Found | undefined>;
	/** What to write for the next build. Undefined if no picture was asked for */
	toFile(): string | undefined;
}

const DAY = 24 * 60 * 60 * 1000;
// A website that did not answer may be back soon
const DAYS = { found: 30, missing: 7 };
/** The only places where a picture can be, as the file comes from the network */
const SAFE_PATH = /^(?:favicons|images)\/[a-z0-9][\w.-]*$/i;

/** Each one has its own day, or all of them would be asked again at once. */
function isFresh(key: string, { path, date }: Entry, now: Date): boolean {
	const days = path ? DAYS.found : DAYS.missing;
	const extra = createHash('sha256').update(key).digest()[0] ?? 0;
	const age = (now.getTime() - Date.parse(date)) / DAY;
	return age >= 0 && age < days + (extra / 256) * (days / 2);
}

function parse(text: string | undefined): Entries {
	const empty = (): Entries => ({ icons: {}, images: {} });
	try {
		const { icons, images } = JSON.parse(text ?? '');
		return { ...empty(), ...(icons && images ? { icons, images } : {}) };
	} catch {
		return empty();
	}
}

export function openPictures(
	/** Reads a file of the last build. Undefined if it is not there */
	read: (path: string) => Promise<Uint8Array | undefined>,
	now = new Date(),
): Pictures {
	const next: Entries = { icons: {}, images: {} };
	let last: Promise<Entries> | undefined;
	const readLast = async () => {
		const content = await read(PICTURES_FILE);
		return parse(content && new TextDecoder().decode(content));
	};
	const readAgain = async (entry?: Entry): Promise<Found | undefined> => {
		const { path } = entry ?? {};
		if (!entry || !path || !SAFE_PATH.test(path)) return undefined;
		const content = await read(path);
		if (!content || !extensionOf(content)) return undefined;
		const { date: _, ...picture } = entry;
		return { ...picture, path, content };
	};

	return {
		async get(kind, key, find) {
			last ??= readLast();
			const entries = (await last)[kind];
			const known = Object.hasOwn(entries, key) ? entries[key] : undefined;
			if (known && isFresh(key, known, now)) {
				const picture = await readAgain(known);
				if (picture || !known.path) {
					next[kind][key] = known;
					return picture;
				}
			}
			// The old one is better than nothing if the website is down
			const found = (await find()) ?? (await readAgain(known));
			const { content: _, ...picture } = found ?? { content: undefined };
			next[kind][key] = { ...picture, date: now.toISOString().slice(0, 10) };
			return found;
		},
		toFile() {
			if (!last) return undefined;
			// Always in the same order, whichever answered first
			const sort = (entries: Record<string, Entry>) =>
				Object.fromEntries(
					Object.entries(entries).sort(([a], [b]) => (a < b ? -1 : 1)),
				);
			const { icons, images } = next;
			return `${JSON.stringify({ icons: sort(icons), images: sort(images) })}\n`;
		},
	};
}

/** For when there is no last build. */
export const noPictures = () => openPictures(async () => undefined);
