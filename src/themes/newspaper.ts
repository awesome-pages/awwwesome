import { html } from '../html';
import type { Group, Item, Site } from '../site';
import css from './newspaper.css?raw';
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
import type { Theme } from './theme';

const row = (item: Item, site: Site) =>
	html`<li ${itemAttributes(item, site)}><div class="top">${link(item, 'cover')}${markerList(item)}</div><p class="text">${description(item)}</p></li>`;

const list = (group: Group, site: Site): ReturnType<typeof html> =>
	html`${
		group.items.length > 0 &&
		html`<ul class="news">${group.items.map((item) => row(item, site))}</ul>`
	}${group.children.map(
		(child) =>
			html`<section id="${child.id}" data-group><h3>${child.title}</h3>${list(child, site)}</section>`,
	)}`;

/** How many columns of the page a section takes, from its number of links. */
const widthOf = (group: Group, site: Site) =>
	!isGrouped(site) || group.count > 14 ? 3 : group.count > 6 ? 2 : 1;

const READING = word(
	'articles?|blogs?|books?|papers|essays?|reading|reads|magazines?|stories|writing|talks|presentations',
);

export const newspaper: Theme = {
	name: 'newspaper',
	description: 'A front page with headlines, columns and short news',
	uses: ['read'],
	suits: [
		{
			by: 'subject',
			score: 68,
			when: ({ title }) => READING.test(title),
			reason: 'It is about things to read, as in a front page',
		},
	],
	defaults: {
		color: '#b91c1c',
		font: 'serif',
		mode: 'light',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#f6f3ea', dark: '#181715' },
	display: 'playfair-display',
	css,
	render: (site) => html`<header>
<div class="edition">${count(site)}<div class="actions">${repositoryLink(site)}${exportButton}${modeToggle}</div></div>
<div class="masthead"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="tools" data-js>${searchField()}${markerFilters(site)}</div>
</header>
${
	isGrouped(site) &&
	site.groups.length > 1 &&
	html`<nav aria-label="Sections"><strong>In this edition</strong><ul>${site.groups.map(
		(group) =>
			html`<li><a href="#${group.id}" data-nav>${group.title}</a></li>`,
	)}</ul></nav>`
}
<main>
${site.groups.map(
	(group) =>
		html`<section class="story wide-${widthOf(group, site)}" id="${group.id}" data-group>${isGrouped(site) && html`<h2>${group.title} <span class="number" data-group-count>${group.count}</span></h2>`}${list(group, site)}</section>`,
)}
${empty}
</main>`,
};
