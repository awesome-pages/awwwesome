import { parseMarkdown } from '@awesome-pages/parser/core';
import client from './client/client.js?raw';
import head from './client/head.js?raw';
import { textOn } from './color';
import { type Config, hasTemplate } from './config';
import { FONTS, type FontFile, fontFaces, fontFiles } from './fonts';
import { html, raw } from './html';
import { colorVariables, seasonCss, seasonLayer, seasonScript } from './season';
import { seoTags } from './seo';
import { toSite } from './site';
import baseCss from './themes/base.css?raw';
import { exportDialog } from './themes/parts';
import type { Resources, ThemeFile } from './themes/theme';

export interface RenderedSite {
	/** The whole page, with its styles and scripts */
	html: string;
	/** Files that the page expects to find beside it */
	fonts: FontFile[];
	files: ThemeFile[];
	links: number;
}

/** Turns the text of a list into a page. Runs in Node.js and in the browser. */
export async function renderSite(
	markdown: string,
	config: Config,
	/** Such as "github:owner/repository@HEAD:README.md" */
	source: string,
	/** Address of the folder with the fonts, when it is not beside the page */
	fontsBase = '',
	/** Address where the site will be, for search engines */
	url?: string,
	/** Text of the file named in `theme.file`, which draws the whole page */
	template = '',
	/** Text of the file named in `theme.head`: markup of the owner of the site */
	headMarkup = '',
	resources: Resources = {},
): Promise<RenderedSite> {
	const { title, description, read } = config;
	const domain = await parseMarkdown(markdown, { source, read });
	const site = toSite(domain, config.settings, { title, description });

	if (hasTemplate(config)) {
		// Only these sites load the engine of the templates
		const { renderTemplate } = await import('./template');
		const data = { site, settings: config.settings };
		return {
			html: renderTemplate(template, data, url),
			fonts: [],
			files: [],
			links: site.items.length,
		};
	}

	const { theme, settings } = config;
	const { color, decorations } = settings;
	const fonts = [...new Set([settings.font, theme.display ?? settings.font])];
	const variables = [
		`--font:${FONTS[settings.font].stack}`,
		`--display:${FONTS[theme.display ?? settings.font].stack}`,
		...colorVariables(color, theme),
	].join(';');
	const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${color}"/><path d="M9 11h14M9 16h14M9 21h9" stroke="${textOn(color)}" stroke-width="2.5" stroke-linecap="round"/></svg>`;

	const body = await theme.render(site, settings, {
		...resources,
		base: fontsBase,
	});
	const page = html`<!doctype html>
<html lang="${site.language}" ${settings.mode !== 'auto' && html`data-mode="${settings.mode}"`}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${seoTags(site, url)}
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}">
<script>${raw(head)}${decorations && raw(seasonScript)}</script>
<style>${raw(fonts.map((font) => fontFaces(font, fontsBase)).join('') + baseCss)}:root{${raw(variables)}}${raw(theme.css)}${decorations && raw(seasonCss(theme))}</style>
${raw(headMarkup)}</head>
<body>
${body}
${theme.hasTools !== false && exportDialog(site)}
${decorations && seasonLayer}
<script>${raw(client)}</script>
</body>
</html>
`;

	return {
		html: page.value,
		fonts: fonts.flatMap(fontFiles),
		files: theme.files?.(page.value) ?? [],
		links: site.items.length,
	};
}
