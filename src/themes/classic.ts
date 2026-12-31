import { z } from 'zod';
import { html } from '../html';
import type { Group, Item, Site } from '../site';
import css from './classic.css?raw';
import {
	count,
	description,
	empty,
	exportButton,
	flatten,
	isGrouped,
	itemAttributes,
	markerFilters,
	markerList,
	modeToggle,
	repositoryLink,
	searchField,
} from './parts';
import type { Theme } from './theme';

const HUES = 8;

const card = (item: Item, site: Site) => {
	const title = html`<a data-link href="${item.url}" target="_blank" rel="noopener">${item.title}</a>`;
	const section = item.sections.at(-1);
	return html`<li class="card" ${itemAttributes(item, site)}>
<div class="top">${section && html`<span class="tag hue-${section.index % HUES}">${section.title}</span>`}${markerList(item)}</div>
${isGrouped(site) ? html`<h3>${title}</h3>` : html`<h2 class="name">${title}</h2>`}
<p class="text">${description(item)}</p>
<div class="actions"><a class="visit" href="${item.url}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">Visit</a><button type="button" class="copy" data-copy="${item.url}" data-js aria-label="Copy the link of ${item.title}"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/></svg></button></div>
</li>`;
};

const cards = (group: Group, site: Site) =>
	group.items.length > 0 &&
	html`<ul class="grid">${group.items.map((item) => card(item, site))}</ul>`;

export const classic: Theme<{ icon?: string }> = {
	name: 'classic',
	description: 'A grid of cards under a header with search and filters',
	uses: ['tools'],
	suits: [
		{
			by: 'shape',
			score: 30,
			when: () => true,
			reason: 'Cards with search and filters suit any list',
		},
	],
	defaults: {
		color: '#3b82f6',
		font: 'inter',
		mode: 'dark',
		groupBy: 'none',
		sortBy: 'original',
	},
	extras: {
		icon: z.string().trim().min(1).max(16).optional(),
	},
	surfaces: { light: '#ffffff', dark: '#020617' },
	css,
	render: (site, settings) => html`<header class="hero">
${modeToggle}
${settings.icon && html`<div class="icon" aria-hidden="true">${settings.icon}</div>`}
<h1>${site.title}</h1>
${site.description && html`<p>${site.description}</p>`}
<div class="facts">${repositoryLink(site)}<span class="total">${site.items.length} links</span></div>
</header>
<main>
<div class="toolbar" data-js>
<div class="row">${searchField()}
${
	site.sections.length > 1 &&
	html`<select data-section-filter aria-label="Section"><option value="">All sections</option>${flatten(
		site.sections,
	).map(
		({ id, title, depth }) =>
			html`<option value="${id}">${'\u00a0\u00a0'.repeat(depth)}${title}</option>`,
	)}</select>`
}
<select data-sort aria-label="Sort by"><option value="original">${settings.sortBy === 'name' ? 'Sort by name' : 'Original order'}</option>${settings.sortBy !== 'name' && html`<option value="name">Sort by name</option>`}</select></div>
<div class="row">${markerFilters(site)}${count(site)}${exportButton}</div>
</div>
${flatten(site.groups).map(
	(group) =>
		html`<section id="${group.id}" ${group.children.length === 0 && html`data-group`}>${isGrouped(site) && html`<h2 class="level-${Math.min(group.depth, 1)}">${group.title}</h2>`}${cards(group, site)}</section>`,
)}
${empty}
</main>`,
};
