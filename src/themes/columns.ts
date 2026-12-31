import { html } from '../html';
import type { Group, Item, Site } from '../site';
import css from './columns.css?raw';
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
import { hasPapers } from './suits';
import type { Theme } from './theme';

const row = (item: Item, site: Site) => html`<li ${itemAttributes(item, site)}>
${link(item, 'cover')}<span class="symbols" aria-hidden="true">${item.markers.map(({ symbol }) => symbol).join(' ')}</span>
<div class="detail" data-detail>
<p class="detail-name">${item.title}</p>
<p class="host">${item.host}</p>
<p class="text">${description(item)}</p>
${markerList(item)}
<p class="path">${item.sections.map(({ title }) => title).join(' / ')}</p>
<a class="visit" href="${item.url}" target="_blank" rel="noopener">Visit <span aria-hidden="true">↗</span></a>
</div>
</li>`;

const list = (group: Group, site: Site): ReturnType<typeof html> =>
	html`${
		group.items.length > 0 &&
		html`<ul class="links">${group.items.map((item) => row(item, site))}</ul>`
	}${group.children.map(
		(child) =>
			html`<section id="${child.id}" data-group><h3>${child.title}</h3>${list(child, site)}</section>`,
	)}`;

export const columns: Theme = {
	name: 'columns',
	description: 'Three panes: sections, links and details',
	uses: ['long'],
	suits: [
		{
			by: 'subject',
			score: 76,
			when: hasPapers,
			reason:
				'Many papers to go through, with the details of each one at the side',
		},
		{
			by: 'shape',
			score: 70,
			when: ({ links, described, top, nested }) =>
				links > 150 && described >= 0.7 && top + nested >= 8,
			reason: ({ top, nested }) =>
				`Its ${top + nested} sections, the links and the details show side by side`,
		},
	],
	defaults: {
		color: '#f97316',
		font: 'inter',
		mode: 'dark',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#ffffff', dark: '#1e1e20' },
	css,
	render: (site) => html`<div class="window">
<header>
<div class="title"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="tools">${searchField()}${markerFilters(site)}${count(site)}${repositoryLink(site)}${exportButton}${modeToggle}</div>
</header>
<div class="panes">
${isGrouped(site) && html`<nav aria-label="Sections">${sheetMenu(site.groups)}</nav>`}
<main>
${site.groups.map(
	(group) =>
		html`<section id="${group.id}" data-group data-sheet>${isGrouped(site) && html`<h2>${group.title}</h2>`}${list(group, site)}</section>`,
)}
${empty}
</main>
<aside data-pane data-js aria-label="Selected link"></aside>
</div>
</div>`,
};
