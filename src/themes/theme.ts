import type { ZodRawShape } from 'zod';
import type { FontName } from '../fonts';
import type { Html } from '../html';
import type { Settings, ThemeDefaults } from '../settings';
import type { Item, Site } from '../site';

/** What only the command line can do: a page in the browser cannot. */
export interface Resources {
	/** Downloads the icons of the websites. Gives the address of each, by host */
	findFavicons?(items: Item[]): Promise<Map<string, string>>;
}

export interface Theme<Extras = unknown> {
	name: string;
	description: string;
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
	render(
		site: Site,
		settings: Settings & Extras,
		resources: Resources,
	): Html | Promise<Html>;
}
