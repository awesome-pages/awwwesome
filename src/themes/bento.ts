import { html } from '../html';
import type { Group, Item, Site } from '../site';
import css from './bento.css?raw';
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

/** Tiles in each row: two, then three, then four */
const SIZES = [2, 2, 3, 3, 3, 4, 4, 4, 4];
const TONES = 5;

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

export const bento: Theme = {
	name: 'bento',
	description: 'Pastel tiles of different sizes, one for each section',
	uses: ['few'],
	suits: [
		{
			by: 'shape',
			score: 90,
			when: ({ links, top }) => links <= 60 && top >= 3 && top <= 9,
			reason: 'It is short enough to fit in tiles, one for each section',
		},
	],
	defaults: {
		color: '#2f221a',
		font: 'plus-jakarta-sans',
		mode: 'light',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#faf6ee', dark: '#191614' },
	css,
	render: (site) => html`<header>
<div class="tile intro"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}<div class="tools">${repositoryLink(site)}${exportButton}${modeToggle}</div></div>
<div class="tile finder">${searchField()}${markerFilters(site)}${count(site)}</div>
</header>
<main>
${site.groups.map(
	(group, index) =>
		html`<section class="tile size-${SIZES[index % SIZES.length]} tone-${index % TONES}" id="${group.id}" data-group>${isGrouped(site) && html`<h2>${group.title} <span class="number" data-group-count>${group.count}</span></h2>`}${list(group, site)}</section>`,
)}
${empty}
</main>`,
};
