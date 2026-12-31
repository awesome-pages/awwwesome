import type { ZodRawShape } from 'zod';
import type { FontName } from '../fonts';
import type { Html } from '../html';
import type { Settings, ThemeDefaults } from '../settings';
import type { Item, Site } from '../site';
import type { Suit } from './suits';

/** Image that a page has for when somebody shares it */
export interface Preview {
	/** Where it is served, relative to the page */
	path: string;
	width: number;
	height: number;
}

/** What only the command line can do: a page in the browser cannot. */
export interface Resources {
	/** Downloads the icons of the websites, or the pictures of who has the
	 * repositories. Gives where each one is, by the address of the link */
	findFavicons?(items: Item[]): Promise<Map<string, string>>;
	/** Downloads the preview images of some links, up to an amount for each
	 * group of addresses. Gives them by the address of the link */
	findPreviews?(
		groups: string[][],
		amount: number,
	): Promise<Map<string, Preview>>;
	/** The page of the last build, for themes that keep what they chose */
	previousPage?(): Promise<string>;
	/** Address of the folder with the files, when it is not beside the page */
	base?: string;
}

/** Something that the page of a theme needs beside it. */
export interface ThemeFile {
	/** Where it is served, relative to the page */
	path: string;
	/** Without it, the file is the one with the same path in "assets" */
	content?: string;
}

/** What a theme is good for, to find one among many in the configurator */
export const USES = [
	'learn',
	'tools',
	'long',
	'read',
	'fun',
	'few',
	'visual',
] as const;
export type Use = (typeof USES)[number];

export interface Theme<Extras = unknown> {
	name: string;
	description: string;
	/** At least one, from the most important */
	uses: Use[];
	/** The lists it is suggested for, and how sure it is of each. Empty for a
	 * theme that only who wants it chooses */
	suits: Suit[];
	/** Values of the common settings when the owner chooses nothing */
	defaults: ThemeDefaults;
	/** Settings that only exist in this theme */
	extras: ZodRawShape;
	/** Main background in each mode, to keep the chosen color readable */
	surfaces: { light: string; dark: string };
	/** Font of the titles, when it is not the chosen one. Used as --display */
	display?: FontName;
	/** False for pages without search, filters and export, made for a few links */
	hasTools?: boolean;
	css: string;
	/** What to put beside the page, given its HTML */
	files?(page: string): ThemeFile[];
	render(
		site: Site,
		settings: Settings & Extras,
		resources: Resources,
	): Html | Promise<Html>;
}
