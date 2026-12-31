import { textOn } from '../color';
import { html } from '../html';
import type { Group, Item, Site } from '../site';
import {
	count,
	description,
	empty,
	exportButton,
	isGrouped,
	itemAttributes,
	link,
	markerFilters,
	markerList,
	modeToggle,
	repositoryLink,
	searchField,
} from './parts';
import type { Theme } from './theme';
import css from './wada.css?raw';

/**
 * Combination 303 of "A Dictionary of Color Combinations", by Sanzo Wada. Its
 * fourth color, Peach Red, is the standard value of the color of the theme.
 */
const NAPLES_YELLOW = '#fbe6a0';
const SLATE_OLIVE = '#253122';
const NEUTRAL_GRAY = '#b6bfc1';

/** Color of each strip and of the cards that alternate over it */
const strips = (color: string) => [
	[color, NAPLES_YELLOW, NEUTRAL_GRAY],
	[SLATE_OLIVE, NAPLES_YELLOW, NEUTRAL_GRAY],
	[NEUTRAL_GRAY, NAPLES_YELLOW, SLATE_OLIVE],
	[NAPLES_YELLOW, NEUTRAL_GRAY, SLATE_OLIVE],
];

const paint = (colors: string[]) =>
	['strip', 'odd', 'even']
		.map((name, index) => {
			const color = colors[index] ?? SLATE_OLIVE;
			return `--${name}:${color};--${name}-ink:${textOn(color) === '#ffffff' ? NAPLES_YELLOW : '#111111'}`;
		})
		.join(';');

const row = (item: Item, site: Site) =>
	html`<li ${itemAttributes(item, site)}><div>${link(item, 'cover')}<p class="text">${description(item)}</p></div>${markerList(item)}</li>`;

const list = (group: Group, site: Site): ReturnType<typeof html> =>
	html`${
		group.items.length > 0 &&
		html`<ul class="links">${group.items.map((item) => row(item, site))}</ul>`
	}${group.children.map(
		(child) =>
			html`<section id="${child.id}" data-group><h3>${child.title}</h3>${list(child, site)}</section>`,
	)}`;

export const wada: Theme = {
	name: 'wada',
	description: 'Vertical strips in a color combination by Sanzo Wada',
	uses: ['few'],
	// Nothing in a list asks for it: it is for who wants it
	suits: [],
	defaults: {
		color: '#f15a30',
		font: 'plus-jakarta-sans',
		mode: 'light',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: NAPLES_YELLOW, dark: SLATE_OLIVE },
	css,
	render: (site, { color }) => {
		const palette = strips(color);
		return html`<div class="layout">
<header>
<div class="title">${modeToggle}<h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
${searchField()}
${markerFilters(site)}
${count(site)}
<div class="actions">${repositoryLink(site)}${exportButton}</div>
</header>
<main>
${site.groups.map(
	(group, index) =>
		html`<section class="strip" id="${group.id}" data-group data-sheet style="${paint(palette[index % palette.length] ?? [])}">${isGrouped(site) && html`<h2><a href="#${group.id}" data-open><span>${group.title}</span> <span class="number" data-group-count>${group.count}</span></a></h2>`}<div class="content">${list(group, site)}</div></section>`,
)}
${empty}
</main>
</div>`;
	},
};
