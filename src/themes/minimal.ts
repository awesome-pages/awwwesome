import { html } from '../html';
import type { Group, Item, Site } from '../site';
import css from './minimal.css?raw';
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

const row = (item: Item, site: Site) => {
	const text = description(item);
	return html`<li ${itemAttributes(item, site)}>${link(item, 'link')}${text && html` — <span class="text">${text}</span>`} ${markerList(item)}</li>`;
};

const list = (group: Group, site: Site): ReturnType<typeof html> =>
	html`${
		group.items.length > 0 &&
		html`<ul class="links">${group.items.map((item) => row(item, site))}</ul>`
	}${group.children.map(
		(child) =>
			html`<section id="${child.id}" data-group><h3>${child.title}</h3>${list(child, site)}</section>`,
	)}`;

export const minimal: Theme = {
	name: 'minimal',
	description: 'Only text and blue links, like the first pages of the web',
	uses: ['read', 'long'],
	suits: [
		{
			by: 'shape',
			score: 85,
			when: ({ links }) => links <= 15,
			reason: 'Only text and links, for a list this short',
		},
		{
			by: 'shape',
			score: 10,
			when: () => true,
			reason: 'Only text and links, for the fastest page',
		},
	],
	defaults: {
		color: '#0000ee',
		font: 'serif',
		mode: 'light',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#ffffff', dark: '#121212' },
	css,
	render: (site) => html`<header>
<h1>${site.title}</h1>
${site.description && html`<p>${site.description}</p>`}
<p class="tools">${repositoryLink(site)}${exportButton}${modeToggle}</p>
${searchField('Search…')}
<div class="tools">${markerFilters(site)}${count(site)}</div>
</header>
<main>
${site.groups.map(
	(group) =>
		html`<section id="${group.id}" data-group>${isGrouped(site) && html`<h2>${group.title} (<span data-group-count>${group.count}</span>)</h2>`}${list(group, site)}</section>`,
)}
${empty}
</main>`,
};
