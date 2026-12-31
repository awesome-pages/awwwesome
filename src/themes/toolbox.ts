import { z } from 'zod';
import { type Html, html } from '../html';
import {
	chosenIcon,
	drawIcon,
	hasIcon,
	iconSheet,
	loadIcons,
	NO_ICON,
	suggestIcon,
} from '../icons';
import type { Item, Site } from '../site';
import { symbolOf } from './elements';
import {
	count,
	description,
	empty,
	exportButton,
	flattenPaths,
	hue,
	isGrouped,
	itemAttributes,
	link,
	markerFilters,
	markerList,
	modeToggle,
	repositoryLink,
	searchField,
} from './parts';
import { word } from './suits';
import type { Theme } from './theme';
import css from './toolbox.css?raw';

export const TILES = ['section-icon', 'initials', 'favicon'] as const;

export interface ToolboxSettings {
	tile: (typeof TILES)[number];
	note?: string;
	/** Names of icons by title of section */
	icons: Record<string, string>;
}

/** The section of the item decides, or else the closest one around it. */
function iconOf({ sections }: Item, icons: Map<string, string>) {
	const section = sections.findLast(({ id }) => icons.has(id));
	const icon = section && icons.get(section.id);
	return icon === NO_ICON ? undefined : icon;
}

const card = (item: Item, tile: Html, color: number, site: Site) =>
	html`<li ${itemAttributes(item, site)} style="${hue(color)}">
<div class="card-top">${tile}<button type="button" class="star" data-favorite data-js aria-pressed="false" aria-label="Favorite ${item.title}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 3 1.1-6.1-4.5-4.3 6.1-.8z"/></svg></button></div>
<div class="card-text">${link(item, 'cover')}<p class="text">${description(item)}</p>${markerList(item)}</div>
</li>`;

const TOOLS = word(
	'tools?|toolbox|toolkits?|apps?|utilit(?:y|ies)|plugins?|extensions?|add-?ons|generators?|skills|mcp(?: servers?)?|services|integrations|workflows',
);
/** "A list of free tools", but not "libraries, books, tools and talks" */
const ABOUT_TOOLS =
	/\b(?:list|collection|catalog|directory|set) of (?:[\w'/-]+ ){0,4}(?:tools|apps|applications|utilities|plugins|extensions|add-?ons|services|generators|servers)\b/i;

export const toolbox: Theme<ToolboxSettings> = {
	name: 'toolbox',
	description: 'A friendly catalog of tools, with an icon for each section',
	uses: ['tools'],
	suits: [
		{
			by: 'subject',
			score: 66,
			when: ({ title, description }) =>
				TOOLS.test(title) || ABOUT_TOOLS.test(description),
			reason: 'It is about tools, and each section gets an icon',
		},
	],
	defaults: {
		color: '#15803d',
		font: 'nunito',
		mode: 'auto',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {
		tile: z.enum(TILES).default(TILES[0]),
		note: z.string().trim().optional(),
		icons: z
			.record(
				z.string({
					invalid_type_error: `must be the name of an icon of lucide.dev/icons, or "${NO_ICON}"`,
				}),
			)
			.default({}),
	},
	surfaces: { light: '#faf8f3', dark: '#292622' },
	css,
	render: async (site, { tile, note, icons: chosen }, { findFavicons }) => {
		const known = await loadIcons();
		for (const [title, name] of Object.entries(chosen)) {
			if (name === NO_ICON || hasIcon(known, name)) continue;
			throw new Error(
				`theme.icons.${title}: "${name}" is not an icon. Use a name from https://lucide.dev/icons or "${NO_ICON}"`,
			);
		}

		const icons = new Map<string, string>();
		for (const { id, title } of site.items.flatMap((item) => item.sections)) {
			const icon = chosenIcon(chosen, title) ?? suggestIcon(title);
			if (icon) icons.set(id, icon);
		}
		const favicons =
			tile === 'favicon' ? await findFavicons?.(site.items) : undefined;

		const used = new Set<string>();
		const draw = (icon: string | undefined) => {
			if (!icon || icon === NO_ICON) return false;
			used.add(icon);
			return drawIcon(icon);
		};
		// Written by the styles, so that a search ignores the initials
		const initials = (item: Item) =>
			html`<span class="tile" aria-hidden="true" data-initials="${symbolOf(item.title)}"></span>`;
		const tileOf = (item: Item) => {
			const favicon = favicons?.get(item.url);
			if (favicon) {
				return html`<span class="tile site"><img src="${favicon}" alt="" width="24" height="24" loading="lazy"></span>`;
			}
			const drawing = tile === 'section-icon' && draw(iconOf(item, icons));
			return drawing
				? html`<span class="tile">${drawing}</span>`
				: initials(item);
		};

		// Counted among the sections with links, as in their buttons
		const places = new Map(site.sections.map(({ id }, index) => [id, index]));
		const colorOf = ({ sections }: Item) =>
			places.get(sections[0]?.id ?? '') ?? 0;

		const text = note || site.description;
		const page = html`<header>
<div class="bar"><span class="badge" aria-hidden="true" data-initials="${symbolOf(site.title)}"></span><h1>${site.title}</h1>${count(site)}<div class="actions">${repositoryLink(site)}${exportButton}${modeToggle}</div></div>
<div class="finder">${searchField('What do you need to do?')}${text && html`<p>${text}</p>`}</div>
${
	site.sections.length > 1 &&
	html`<div class="sections" role="group" aria-label="Section" data-js><button type="button" data-section-filter value="" aria-pressed="true">All <span class="number">${site.items.length}</span></button>${site.sections.map(
		(section, index) =>
			html`<button type="button" data-section-filter value="${section.id}" aria-pressed="false" style="${hue(index)}">${draw(icons.get(section.id))}${section.title} <span class="number">${section.count}</span></button>`,
	)}</div>`
}
${markerFilters(site)}
<nav class="favorites" data-favorites aria-label="Your favorites" hidden><span class="favorites-title">Your favorites</span><ul class="favorites-list"></ul></nav>
</header>
<main>${flattenPaths(site.groups).map(
			(group) =>
				html`<section id="${group.id}" data-group>${isGrouped(site) && html`<h2>${group.path}</h2>`}<ul class="cards">${group.items.map((item) => card(item, tileOf(item), colorOf(item), site))}</ul></section>`,
		)}${empty}</main>`;
		return html`${used.size > 0 && iconSheet(known, used)}${page}`;
	},
};
