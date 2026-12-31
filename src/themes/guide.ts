import { html } from '../html';
import type { Group, Site } from '../site';
import css from './guide.css?raw';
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

const navigation = (groups: Group[]): ReturnType<typeof html> =>
	html`<ul>${groups.map(
		(group) =>
			html`<li><a href="#${group.id}" data-nav><span>${group.title}</span> <span class="number">${group.count}</span></a>${group.children.length > 0 && navigation(group.children)}</li>`,
	)}</ul>`;

const section = (
	group: Group,
	site: Site,
	depth = 0,
): ReturnType<typeof html> => {
	const title = html`${group.title} <span class="number" data-group-count>${group.count}</span>`;
	return html`<section id="${group.id}" data-group>
${isGrouped(site) && (depth === 0 ? html`<h2>${title}</h2>` : html`<h3>${title}</h3>`)}
${
	group.items.length > 0 &&
	html`<ul class="rows">${group.items.map(
		(item) =>
			html`<li ${itemAttributes(item, site)}><p class="text">${link(item, 'cover')} ${description(item)}</p>${markerList(item)}</li>`,
	)}</ul>`
}
${group.children.map((child) => section(child, site, depth + 1))}
</section>`;
};

export const guide: Theme = {
	name: 'guide',
	description: 'A side menu of sections and one line for each link',
	uses: ['learn', 'long'],
	suits: [
		{
			by: 'shape',
			score: 65,
			when: ({ top, nested }) => top + nested >= 7,
			reason: ({ top, nested }) =>
				`A side menu keeps its ${top + nested} sections always within reach`,
		},
		{
			by: 'shape',
			score: 20,
			when: () => true,
			reason: 'One line for each link is easy to read',
		},
	],
	defaults: {
		color: '#0f6b4f',
		font: 'plus-jakarta-sans',
		mode: 'light',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#f8f7f3', dark: '#191917' },
	css,
	render: (site) => html`<div class="layout">
<aside>
<div class="brand"><strong>${site.title}</strong>${modeToggle}</div>
${searchField()}
${
	isGrouped(site) &&
	html`<details open data-folded><summary>Sections</summary><nav aria-label="Sections">${navigation(site.groups)}</nav></details>`
}
</aside>
<main>
<header>
<h1>${site.title}</h1>
${site.description && html`<p>${site.description}</p>`}
<div class="tools">${markerFilters(site)}${count(site)}${exportButton}${repositoryLink(site)}</div>
</header>
${site.groups.map((group) => section(group, site))}
${empty}
</main>
</div>`,
};
