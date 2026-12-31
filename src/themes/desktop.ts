import { html } from '../html';
import type { Group, Item, Site } from '../site';
import css from './desktop.css?raw';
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
	sheetMenu,
} from './parts';
import { word } from './suits';
import type { Theme } from './theme';

const folder = html`<svg viewBox="0 0 32 26" width="32" height="26" aria-hidden="true"><path d="M1 4h11l3 3h16v18H1z" fill="#ffcf33" stroke="#000"/><path d="M2 9h28" stroke="#fff3c0"/></svg>`;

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

const COMPUTERS = word(
	'windows|mac ?os|mac|retro\\w*|vintage|nostalgi\\w*|ms-?dos|amiga|commodore|desktops?|operating systems?|electron',
);

export const desktop: Theme = {
	name: 'desktop',
	description: 'A computer of the nineties: folders, windows and a taskbar',
	uses: ['fun'],
	suits: [
		{
			by: 'subject',
			score: 56,
			when: ({ title }) => COMPUTERS.test(title),
			reason: 'It is about computers, and each section opens in a window',
		},
	],
	defaults: {
		color: '#000080',
		font: 'tahoma',
		mode: 'light',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#ffffff', dark: '#1c1c1c' },
	css,
	render: (site) => html`<div class="screen">
${isGrouped(site) && html`<nav aria-label="Sections">${sheetMenu(site.groups, folder)}</nav>`}
<div class="window browser">
<header class="bar"><h1>${site.title}</h1></header>
<div class="menu">${site.description && html`<p>${site.description}</p>`}${repositoryLink(site)}${exportButton}</div>
<main>
${site.groups.map(
	(group) =>
		html`<section id="${group.id}" data-group data-sheet>${isGrouped(site) && html`<h2>${group.title}</h2>`}${list(group, site)}</section>`,
)}
${empty}
</main>
<p class="status">${count(site)}</p>
</div>
<div class="window find" data-js>
<p class="bar">Find</p>
<div class="fields">${searchField('Type a name…')}${markerFilters(site)}</div>
</div>
<footer><span class="start">${folder}${site.title}</span>${modeToggle}</footer>
</div>`,
};
