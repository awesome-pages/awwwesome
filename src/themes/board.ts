import { html } from '../html';
import type { Group, Item, Site } from '../site';
import css from './board.css?raw';
import {
	count,
	description,
	empty,
	exportButton,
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
import { isMostlyNested } from './suits';
import type { Theme } from './theme';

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

export const board: Theme = {
	name: 'board',
	description: 'A board with one column of cards for each section',
	uses: ['tools'],
	suits: [
		{
			by: 'shape',
			score: 80,
			when: (list) =>
				list.top >= 3 &&
				list.top <= 6 &&
				list.links <= 100 &&
				!isMostlyNested(list),
			reason: ({ top }) => `Its ${top} sections fit side by side, as columns`,
		},
	],
	defaults: {
		color: '#2563eb',
		font: 'inter',
		mode: 'light',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#eef3f9', dark: '#10151d' },
	css,
	render: (site) => html`<div class="window">
<header>
<div class="title"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="tools">${searchField()}${markerFilters(site)}${count(site)}${exportButton}${repositoryLink(site)}${modeToggle}</div>
</header>
<main>
${site.groups.map(
	(group, index) =>
		html`<section class="column" id="${group.id}" data-group style="${hue(index)}">${isGrouped(site) && html`<h2>${group.title} <span class="number" data-group-count>${group.count}</span></h2>`}<div class="cards">${list(group, site)}</div></section>`,
)}
${empty}
</main>
</div>`,
};
