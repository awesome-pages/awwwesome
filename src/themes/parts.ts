import { type Html, html, raw } from '../html';
import type { Group, Item, Marker, Site } from '../site';

/** What the script of the page needs to know about an item. */
export function itemAttributes(item: Item, site: Site): Html {
	const markers = site.markers.flatMap(({ symbol }, index) =>
		item.markers.some((marker) => marker.symbol === symbol) ? [index] : [],
	);
	return html`data-item="${item.id}" data-name="${item.title}" data-host="${item.host}" data-markers="${markers.join(' ')}" data-sections="${item.sections.map(({ id }) => id).join(' ')}"`;
}

export const markerText = ({ symbol, label }: Marker) =>
	label
		? html`<span aria-hidden="true">${symbol}</span> ${label}`
		: html`${symbol}`;

export const markerList = ({ markers }: Item) =>
	markers.length > 0 &&
	html`<span class="markers">${markers.map(
		(marker) => html`<span class="marker">${markerText(marker)}</span>`,
	)}</span>`;

export const markerFilters = ({ markers }: Site) =>
	markers.length > 0 &&
	html`<div class="filters" role="group" aria-label="Filter by marker" data-js>${markers.map(
		(marker, index) =>
			html`<button type="button" class="filter" data-marker="${index}" aria-pressed="false">${markerText(marker)}</button>`,
	)}</div>`;

export const searchField = (placeholder = 'Search links…') =>
	html`<input class="search" type="search" data-search data-js placeholder="${placeholder}" aria-label="Search links" autocomplete="off" spellcheck="false">`;

/** For themes with progress. See progress.js, which also fills the counts */
export const stateFilters = () =>
	html`<div class="states" role="group" aria-label="Show" data-js>${(
		[
			['all', 'All'],
			['todo', 'To do'],
			['done', 'Done'],
			['skipped', 'Skipped'],
		] as const
	).map(
		([value, label]) =>
			html`<button type="button" data-state="${value}" aria-pressed="${String(value === 'all')}">${label} <b></b></button>`,
	)}</div>`;

/** The parser already left only safe markup; here the paragraph is unwrapped. */
export const description = ({ descriptionHtml }: Item) =>
	descriptionHtml && raw(descriptionHtml.replace(/^<p>|<\/p>$/g, ''));

export const link = (item: Item, className: string) =>
	html`<a class="${className}" data-link href="${item.url}" target="_blank" rel="noopener">${item.title}</a>`;

export const repositoryLink = (
	{ repository }: Site,
	className = 'repository',
) =>
	repository &&
	html`<a class="${className}" href="https://github.com/${repository}">View on GitHub</a>`;

export const modeToggle = html`<button type="button" class="mode" data-mode-toggle data-js aria-label="Switch between light and dark"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor"/></svg></button>`;

export const count = ({ items }: Site) =>
	html`<span class="count" data-count aria-live="polite">${items.length} links</span>`;

export const empty = html`<div class="empty" data-empty hidden><p>No links match these filters.</p><button type="button" data-clear>Clear filters</button></div>`;

/** Without grouping there is a single group, and its title says nothing. */
export const isGrouped = ({ groups }: Site) => groups[0]?.id !== 'all';

export const flatten = (
	groups: Group[],
	depth = 0,
): (Group & { depth: number })[] =>
	groups.flatMap((group) => [
		{ ...group, depth },
		...flatten(group.children, depth + 1),
	]);

/** Sections with links of their own, named after the ones around them. */
export const flattenPaths = (
	groups: Group[],
	path: string[] = [],
): (Group & { path: string })[] =>
	groups.flatMap((group) => {
		const titles = [...path, group.title];
		return [
			...(group.items.length > 0
				? [{ ...group, path: titles.join(' / ') }]
				: []),
			...flattenPaths(group.children, titles),
		];
	});

/** A steady color for each section, readable over the page in both modes. */
export const hue = (index: number) => `--hue:${(250 + index * 67) % 360}`;

/** Menu for themes that show one section at a time. See "sheets" in client.js */
export const sheetMenu = (groups: Group[], icon: Html | false = false) =>
	html`<ul>${groups.map(
		(group) =>
			html`<li><a href="#${group.id}" data-open>${icon}<span>${group.title}</span> <span class="number" data-open-count>${group.count}</span></a></li>`,
	)}</ul>`;

export const exportButton = html`<button type="button" class="export" data-export data-js aria-haspopup="dialog">Export bookmarks</button>`;

/** Titles of the sections, which become the folders of the exported file. */
const folders = ({ sections }: Site) =>
	raw(
		JSON.stringify(
			sections.flatMap(function toFolder({ id, title, children }): object[] {
				return [{ id, title }, ...children.flatMap(toFolder)];
			}),
		).replaceAll('<', '\\u003c'),
	);

/** The same in every theme, drawn with the colors of each one. */
export const exportDialog = (
	site: Site,
) => html`<dialog class="exporter" data-exporter aria-labelledby="exporter-title">
<form method="dialog">
<div class="exporter-top"><strong id="exporter-title">Export to bookmarks</strong><button type="submit" value="cancel" aria-label="Close" formnovalidate>✕</button></div>
<fieldset data-export-scope><legend>Links to export</legend>
<label><input type="radio" name="scope" value="filtered"> Filtered links (<span data-export-count>0</span>)</label>
<label><input type="radio" name="scope" value="all" checked> All links (${site.items.length})</label>
</fieldset>
${site.sections.length > 0 && html`<label><input type="checkbox" name="folders" checked> One folder per section</label>`}
<button type="submit" class="exporter-download" value="download">Download bookmarks.html</button>
<ol><li>In Chrome, open <b>Bookmarks and lists</b></li><li>Choose <b>Import bookmarks and settings</b></li><li>Select <b>Bookmarks HTML file</b> and pick this file</li></ol>
<p>Other browsers can import the same file.</p>
</form>
<script type="application/json" data-folders>${folders(site)}</script>
</dialog>`;
