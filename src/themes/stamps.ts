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
import css from './stamps.css?raw';
import { word } from './suits';
import type { Theme } from './theme';

const INKS = 5;

/** Position of each link in the list, which a stamp shows as its number. */
type Numbers = Map<string, number>;

const serial = (position = 0) => `Nº ${String(position).padStart(3, '0')}`;

/** The first marker of a link is also its postmark, over the corner. */
const stamp = (item: Item, site: Site, numbers: Numbers) =>
	html`<li class="stamp" ${itemAttributes(item, site)}><div class="paper"><div class="face"><p class="host">${item.host}</p>${link(item, 'cover')}${item.descriptionHtml && html`<p class="text">${description(item)}</p>`}<div class="foot">${markerList(item)}<span class="serial" aria-hidden="true">${serial(numbers.get(item.id))}</span></div></div></div>${item.markers[0] && html`<span class="postmark" aria-hidden="true">${item.markers[0].symbol}</span>`}</li>`;

const list = (
	group: Group,
	site: Site,
	numbers: Numbers,
): ReturnType<typeof html> =>
	html`${
		group.items.length > 0 &&
		html`<ul class="album">${group.items.map((item) => stamp(item, site, numbers))}</ul>`
	}${group.children.map(
		(child) =>
			html`<section id="${child.id}" data-group><h3>${child.title} <span class="number" data-group-count>${child.count}</span></h3>${list(child, site, numbers)}</section>`,
	)}`;

const MAIL = word(
	'e-?mails?|mail|postal|stamps?|travel|travell?ing|museums?|history|geography|countries|digital nomads?',
);

export const stamps: Theme = {
	name: 'stamps',
	description: 'A stamp album, with a perforated stamp for each link',
	uses: ['fun', 'visual'],
	suits: [
		{
			by: 'subject',
			score: 80,
			when: ({ title, links }) => MAIL.test(title) && links <= 300,
			reason:
				'It is about mail, places or history, and each link becomes a stamp',
		},
	],
	defaults: {
		color: '#9b2c1f',
		font: 'inter',
		mode: 'light',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#f7f1e3', dark: '#171513' },
	display: 'playfair-display',
	css,
	render: (site) => {
		const numbers = new Map(site.items.map(({ id }, index) => [id, index + 1]));
		return html`<header>
<div class="title"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="actions">${repositoryLink(site)}${exportButton}${modeToggle}</div>
</header>
<div class="tools" data-js>${searchField()}${markerFilters(site)}${count(site)}</div>
${
	isGrouped(site) &&
	site.groups.length > 1 &&
	html`<nav aria-label="Sections"><ul>${site.groups.map(
		(group, index) =>
			html`<li class="ink-${index % INKS}"><a href="#${group.id}" data-nav>${group.title} <span class="number">${group.count}</span></a></li>`,
	)}</ul></nav>`
}
<main>
${site.groups.map(
	(group, index) =>
		html`<section class="page ink-${index % INKS}" id="${group.id}" data-group>${isGrouped(site) && html`<h2>${group.title} <span class="number" data-group-count>${group.count}</span></h2>`}${list(group, site, numbers)}</section>`,
)}
${empty}
</main>`;
	},
};
