import { html } from '../html';
import type { Group, Item, Site } from '../site';
import css from './comic.css?raw';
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

const INKS = 5;
const COLUMNS = 12;

/** Each line has two panels, and the one with more links is the widest. */
function sizeOf(groups: Group[], index: number) {
	const other = groups[index % 2 === 0 ? index + 1 : index - 1];
	const own = groups[index]?.count ?? 0;
	if (!other) return COLUMNS;
	if (own === other.count) return index % 4 < 2 === (index % 2 === 0) ? 7 : 5;
	const share = Math.round((own / (own + other.count)) * COLUMNS);
	return Math.min(
		8,
		Math.max(4, share === 6 ? (own > other.count ? 7 : 5) : share),
	);
}

const row = (item: Item, site: Site) =>
	html`<li ${itemAttributes(item, site)}><div class="top">${link(item, 'cover')}${markerList(item)}</div>${item.descriptionHtml && html`<p class="text">${description(item)}</p>`}</li>`;

const list = (group: Group, site: Site): ReturnType<typeof html> =>
	html`${
		group.items.length > 0 &&
		html`<ul class="strip">${group.items.map((item) => row(item, site))}</ul>`
	}${group.children.map(
		(child) =>
			html`<section id="${child.id}" data-group><h3>${child.title}</h3>${list(child, site)}</section>`,
	)}`;

const FUNNY = word(
	'comics?|manga|anime|cartoons?|memes?|funny|funniest|hilarious|jokes?|humou?r|superhero(?:es)?|weird|useless',
);

export const comic: Theme = {
	name: 'comic',
	description: 'A comic book page with panels and speech bubbles',
	uses: ['fun'],
	suits: [
		{
			by: 'subject',
			score: 93,
			when: ({ title, links }) => FUNNY.test(title) && links <= 300,
			reason: 'It is a fun subject, and each link gets a panel of a comic book',
		},
	],
	defaults: {
		color: '#ffd60a',
		font: 'plus-jakarta-sans',
		mode: 'light',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#ffffff', dark: '#17171c' },
	display: 'bangers',
	css,
	render: (site) => html`<header class="panel">
<div class="title"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="actions">${repositoryLink(site)}${exportButton}${modeToggle}</div>
</header>
<div class="panel tools" data-js>${searchField()}${markerFilters(site)}${count(site)}</div>
<main>
${site.groups.map(
	(group, index) =>
		html`<section class="panel ink-${index % INKS}" style="--size:${sizeOf(site.groups, index)}" id="${group.id}" data-group>${isGrouped(site) && html`<h2>${group.title} <span class="number" data-group-count>${group.count}</span></h2>`}${list(group, site)}</section>`,
)}
${empty}
</main>`,
};
