import { html } from '../html';
import type { Item, Site } from '../site';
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
import { hasPapers, word } from './suits';
import css from './table.css?raw';
import type { Theme } from './theme';

const row = (item: Item, site: Site, withMarkers: boolean) => {
	const section = item.sections.at(-1);
	return html`<tr ${itemAttributes(item, site)}>
<td class="name">${link(item, 'link')}</td>
<td class="description text">${description(item)}</td>
<td class="section">${section && html`<span style="${hue(section.index)}">${section.title}</span>`}</td>
${withMarkers && html`<td class="marker-cell">${markerList(item)}</td>`}
<td class="address">${item.host}</td>
</tr>`;
};

const COMPARING = word('alternatives?|comparisons?|compared?|versus|vs');

export const table: Theme = {
	name: 'table',
	description: 'A table with sortable columns, for long lists',
	uses: ['long'],
	suits: [
		{
			by: 'subject',
			score: 78,
			when: hasPapers,
			reason: 'Most of it are papers, and a table is quick to scan and to sort',
		},
		{
			by: 'subject',
			score: 74,
			when: ({ title }) => COMPARING.test(title),
			reason: 'It is about alternatives, which are easy to compare in rows',
		},
		{
			by: 'shape',
			score: 60,
			when: ({ links }) => links > 60,
			reason: ({ links }) =>
				`It has ${links} links, and rows with columns to sort are quick to scan`,
		},
	],
	defaults: {
		color: '#0f766e',
		font: 'inter',
		mode: 'light',
		groupBy: 'none',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#ffffff', dark: '#111513' },
	css,
	render: (site) => {
		const withMarkers = site.items.some(({ markers }) => markers.length > 0);
		const columns = [
			'Name',
			'Description',
			'Section',
			...(withMarkers ? ['Marker'] : []),
			'Address',
		];
		return html`<header>
<div class="title"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="tools">${searchField()}${markerFilters(site)}${count(site)}${exportButton}${repositoryLink(site)}${modeToggle}</div>
</header>
<main>
<table>
<thead><tr>${columns.map(
			(title) =>
				html`<th scope="col" class="${title.toLowerCase()}"><button type="button" data-sort-column>${title}</button></th>`,
		)}</tr></thead>
${flattenPaths(site.groups).map(
	(group) =>
		html`<tbody id="${group.id}" data-group>${
			isGrouped(site) &&
			html`<tr class="heading"><td colspan="${columns.length}"><h2>${group.path} <span class="number" data-group-count>${group.count}</span></h2></td></tr>`
		}${group.items.map((item) => row(item, site, withMarkers))}</tbody>`,
)}
</table>
${empty}
</main>`;
	},
};
