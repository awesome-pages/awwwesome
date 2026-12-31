import { html } from '../html';
import type { Group, Item, Site } from '../site';
import css from './elements.css?raw';
import {
	count,
	description,
	empty,
	exportButton,
	flattenPaths,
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
import { word } from './suits';
import type { Theme } from './theme';

/** Two letters for a name: "Broken Link Checker" is Bl and "lychee" is Ly. */
export function symbolOf(name: string): string {
	const words = name
		.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
		.split(/[^\p{L}\p{N}]+/u)
		.filter(Boolean);
	const [first = '?', second] = words;
	const [one = '', two = ''] = first;
	return one.toUpperCase() + (second?.[0] ?? two).toLowerCase();
}

/** Written by the styles, so that searching for "12" ignores the numbers. */
const tile = (item: Item, number: number) =>
	html`<span class="symbol" aria-hidden="true" data-symbol="${symbolOf(item.title)}" data-number="${number}"></span>`;

const row = (item: Item, number: number, site: Site) =>
	html`<li ${itemAttributes(item, site)} style="${hue(item.sections[0]?.index ?? 0)}">
${tile(item, number)}${link(item, 'cover')}<span class="symbols" aria-hidden="true">${item.markers.map(({ symbol }) => symbol).join(' ')}</span>
<div class="detail" data-detail>
<div class="sample" style="${hue(item.sections[0]?.index ?? 0)}">${tile(item, number)}</div>
<p class="detail-name">${item.title}</p>
<p class="path">${item.sections.map(({ title }) => title).join(' / ')}</p>
<p class="text">${description(item)}</p>
${markerList(item)}
<div class="end"><span class="host">${item.host}</span><a class="visit" href="${item.url}" target="_blank" rel="noopener">Visit <span aria-hidden="true">↗</span></a></div>
</div>
</li>`;

const block = (
	group: Group & { path: string },
	numbers: Map<string, number>,
	site: Site,
) =>
	html`<section id="${group.id}" data-group>${isGrouped(site) && html`<h2>${group.path}</h2>`}<ul>${group.items.map((item) => row(item, numbers.get(item.id) ?? 0, site))}</ul></section>`;

const SCIENCE = word(
	'chemi\\w+|physics|biolog\\w+|bioinformatics|neuro\\w+|genom\\w+|astro\\w+|geo(?:logy|physics|science)|(?<!(?:data|computer|social)[ -])sciences?|math\\w*|(?<!post-)quantum|materials science|drug discovery',
);

export const elements: Theme = {
	name: 'elements',
	description: 'A periodic table where each link is an element',
	uses: ['fun'],
	suits: [
		{
			by: 'subject',
			score: 58,
			when: ({ title, links }) => SCIENCE.test(title) && links <= 300,
			reason:
				'It is about science, and each link becomes an element of a table',
		},
	],
	defaults: {
		color: '#1e293b',
		font: 'inter',
		mode: 'light',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#f8fafc', dark: '#0c1017' },
	css,
	render: (site) => {
		const numbers = new Map(site.items.map(({ id }, index) => [id, index + 1]));
		return html`<header>
<div class="title"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="actions">${repositoryLink(site)}${exportButton}${modeToggle}</div>
</header>
<div class="tools" data-js>${searchField()}${markerFilters(site)}${count(site)}</div>
${
	site.sections.length > 1 &&
	html`<div class="legend" role="group" aria-label="Section" data-js><button type="button" data-section-filter value="" aria-pressed="true">All</button>${site.sections.map(
		({ id, title, count }, index) =>
			html`<button type="button" data-section-filter value="${id}" aria-pressed="false" style="${hue(index)}">${title} (${count})</button>`,
	)}</div>`
}
<div class="panes">
<main>${flattenPaths(site.groups).map((group) => block(group, numbers, site))}${empty}</main>
<aside data-pane data-js aria-label="Selected link"></aside>
</div>`;
	},
};
