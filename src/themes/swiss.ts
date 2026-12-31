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
import { word } from './suits';
import css from './swiss.css?raw';
import type { Theme } from './theme';

const number = (index: number) => String(index + 1).padStart(2, '0');

const row = (item: Item, site: Site) =>
	html`<li ${itemAttributes(item, site)}>${link(item, 'cover')}<p class="text">${description(item)}</p>${markerList(item)}</li>`;

const list = (group: Group, site: Site): ReturnType<typeof html> =>
	html`${
		group.items.length > 0 &&
		html`<ul class="links">${group.items.map((item) => row(item, site))}</ul>`
	}${group.children.map(
		(child) =>
			html`<section id="${child.id}" data-group><h3>${child.title}</h3>${list(child, site)}</section>`,
	)}`;

const DESIGN = word(
	'(?<!(?:system|software|sliced|driven|level|game|hardware|chip|asic|api|database|material)[ -])design(?! patterns?)|designers?|typography|fonts?|icons?|logos?|illustrations?|ux|ui|svg|css',
);

export const swiss: Theme = {
	name: 'swiss',
	description: 'A strict grid with heavy type and numbered sections',
	uses: ['read'],
	suits: [
		{
			by: 'subject',
			score: 62,
			when: ({ title }) => DESIGN.test(title),
			reason: 'It is about design, and this one is all grid and type',
		},
	],
	defaults: {
		color: '#e00000',
		font: 'archivo',
		mode: 'light',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#ffffff', dark: '#111111' },
	css,
	render: (site) => html`<header>
<h1>${site.title}</h1>
<div class="intro">${site.description && html`<p>${site.description}</p>`}<div class="tools">${repositoryLink(site)}${exportButton}${modeToggle}</div></div>
</header>
<div class="tools finder" data-js>${searchField('Search…')}${markerFilters(site)}${count(site)}</div>
<div class="layout">
${
	isGrouped(site) &&
	html`<details open data-folded><summary>Sections</summary><nav aria-label="Sections"><ul>${site.groups.map(
		(group, index) =>
			html`<li><a href="#${group.id}" data-nav data-number="${number(index)}"><span>${group.title} (${group.count})</span></a></li>`,
	)}</ul></nav></details>`
}
<main>
${site.groups.map(
	(group, index) =>
		html`<section id="${group.id}" data-group>${isGrouped(site) && html`<h2 data-number="${number(index)}">${group.title}</h2>`}${list(group, site)}</section>`,
)}
${empty}
</main>
</div>`,
};
