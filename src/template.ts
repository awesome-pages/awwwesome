import { Liquid } from 'liquidjs';
import { seoTags } from './seo';
import type { TemplateSettings } from './settings';
import type { SiteV1 } from './site';
import { flatten } from './themes/parts';

/** What a template reads. Like SiteV1, it only receives new fields. */
export interface TemplateData {
	site: SiteV1;
	/** What is under `theme` in awwwesome.yml, as it was written */
	settings: TemplateSettings;
}

/** Draws the whole page with a Liquid template of the owner of the list. */
export function renderTemplate(
	template: string,
	data: TemplateData,
	/** Address where the site will be, for search engines */
	url?: string,
): string {
	const engine = new Liquid({
		// A list is written by many people: its text never becomes markup
		outputEscape: 'escape',
		strictFilters: true,
		// A template is a single file, and reads no other
		templates: {},
	});
	engine.registerTag('seo', { render: () => seoTags(data.site, url).value });
	// Liquid has no recursion, so this is how a template reaches every level
	engine.registerFilter('flatten', (groups: unknown) =>
		Array.isArray(groups) ? flatten(groups) : [],
	);
	try {
		return engine.parseAndRenderSync(template, data);
	} catch (error) {
		throw new Error(`theme.file: ${(error as Error).message}`);
	}
}
