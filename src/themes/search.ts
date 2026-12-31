import { z } from 'zod';
import searchScript from '../client/search.js?raw';
import { type Html, html, raw } from '../html';
import type { Group, Item, Site } from '../site';
import {
	count,
	description,
	exportButton,
	hue,
	isGrouped,
	itemAttributes,
	link,
	markerFilters,
	markerList,
	modeToggle,
	repositoryLink,
} from './parts';
import css from './search.css?raw';
import type { Theme } from './theme';

export interface SearchSettings {
	favicons: boolean;
}

/** Sections on the first page. The others are one click away */
const FIRST = 12;
const LARGEST = 5;

/**
 * The groups that divide the list best. When one of them has most of the
 * links, as "Software" in a list of software, the ones inside it say more.
 */
export function shelvesOf(site: Site): Group[] {
	if (!isGrouped(site)) return [];
	let shelves = site.groups;
	for (;;) {
		const main = shelves.find(
			({ count, children }) =>
				count > site.items.length / 2 && children.length > 1,
		);
		if (!main) return shelves;
		shelves = shelves.flatMap((shelf) =>
			shelf === main ? main.children : [shelf],
		);
	}
}

const itemsOf = ({ items, children }: Group): Item[] => [
	...items,
	...children.flatMap(itemsOf),
];

const LINKS_AT_THE_END =
	/\s*\((?:<a [^>]*>[^<]*<\/a>(?:,\s*)?)+\)\.?(?=(?:<\/p>)?$)/;

/** Links such as "(Demo, Source Code)" have a line of their own. */
export function splitLinks(item: Item): {
	text: Html | string | null;
	more: Item['links'];
} {
	const { descriptionHtml, links } = item;
	const more = descriptionHtml?.match(LINKS_AT_THE_END)?.[0];
	if (!descriptionHtml || !more) {
		return { text: description(item) || null, more: [] };
	}
	const amount = more.match(/<a /g)?.length ?? 0;
	const rest = descriptionHtml.replace(LINKS_AT_THE_END, '');
	return {
		text: description({ ...item, descriptionHtml: rest }) || null,
		more: links.slice(-amount),
	};
}

// The script comes after all the links, and the first page would show until
// then. These two run while the page arrives, when its address has a search
const EARLY_PAGE = `if(location.hash.length>1)document.currentScript.parentElement.dataset.page='results'`;
const EARLY_WORDS = `document.querySelector('[data-search]').value=new URLSearchParams(location.hash.slice(1)).get('q')??''`;

const amount = (value: number) => value.toLocaleString('en');

const initial = (title: string) =>
	(title.match(/[\p{L}\p{N}]/u)?.[0] ?? '#').toUpperCase();

const result = (
	item: Item,
	site: Site,
	shelves: string[],
	/** Set in the first link of a section, where its address leads */
	id: string | undefined,
	favicon: string | undefined,
) => {
	const { text, more } = splitLinks(item);
	const section = item.sections.at(-1);
	return html`<li ${itemAttributes(item, site)} data-shelves="${shelves.join(' ')}"${id && html` id="${id}"`}>
<div class="place">${
		favicon
			? html`<span class="icon"><img src="${favicon}" alt="" width="18" height="18" loading="lazy" decoding="async"></span>`
			: html`<span class="icon" style="${hue(section?.index ?? 0)}" aria-hidden="true" data-initial="${initial(item.title)}"></span>`
	}<div><span class="host">${item.host}</span>${section && html`<span class="section">${section.title}</span>`}</div></div>
<h3>${link(item, 'title')}</h3>
${text && html`<p class="text">${text}</p>`}
${more.length > 0 && html`<p class="more">${more.map(({ title, url }) => html`<a href="${url}" target="_blank" rel="noopener">${title}</a>`)}</p>`}
${markerList(item)}
</li>`;
};

export const search: Theme<SearchSettings> = {
	name: 'search',
	description: 'A search page with ranked results, for very long lists',
	uses: ['long', 'tools'],
	suits: [
		{
			by: 'need',
			score: 100,
			when: ({ links }) => links > 500,
			reason: ({ links }) =>
				`With ${links} links, it is faster to search than to scroll`,
		},
	],
	defaults: {
		color: '#0f766e',
		font: 'inter',
		mode: 'auto',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: { favicons: z.boolean().default(false) },
	surfaces: { light: '#ffffff', dark: '#0e1414' },
	css,
	render: async (site, { favicons }, { findFavicons }) => {
		const icons = favicons ? await findFavicons?.(site.items) : undefined;
		const shelves = shelvesOf(site);
		const largest = [...shelves].sort((a, b) => b.count - a.count);
		const first = new Set(largest.slice(0, FIRST));
		const shelfLink = ({ id, title, count: links }: Group, isListed = true) =>
			html`<li><a href="#${id}" data-go="${id}"${isListed && html` data-shelf="${title}"`}>${title}</a>${!isListed && html` <span>${amount(links)}</span>`}</li>`;

		// Where each link is. By marker, it can be in more than one place
		const places = new Map<string, string[]>();
		// The first link of each section, for who has no script
		const ids = new Map<string, string>();
		for (const shelf of shelves) {
			const items = itemsOf(shelf);
			for (const { id } of items) {
				places.set(id, [...(places.get(id) ?? []), shelf.id]);
			}
			const start = items.find(({ id }) => !ids.has(id));
			if (start) ids.set(start.id, shelf.id);
		}

		const total = amount(site.items.length);
		const others = shelves.filter((shelf) => !first.has(shelf));
		return html`<div class="finder" data-finder data-page="home"><script>${raw(EARLY_PAGE)}</script>
<header>
<h1><a href="#" data-home>${site.title}</a></h1>
<form role="search" data-form data-js><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M9 3.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zm4 9.5 4 4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg><input type="search" data-search placeholder="Search ${total} links" aria-label="Search links" autocomplete="off" spellcheck="false" enterkeyhint="search"><button type="submit">Search</button></form>
<div class="actions">${repositoryLink(site)}${exportButton}${modeToggle}</div>
</header>
<script>${raw(EARLY_WORDS)}</script>
<main>
<section class="home" data-on="home">
${site.description && html`<p class="about">${site.description}</p>`}
<p class="starters" data-js><button type="button" data-surprise>Surprise me</button><button type="button" data-all>See all ${total} links</button></p>
${
	shelves.length > 1 &&
	html`<nav aria-labelledby="browse"><h2 id="browse">Browse by section</h2>
<ul class="shelves">${shelves.filter((shelf) => first.has(shelf)).map((shelf) => shelfLink(shelf))}</ul>
${others.length > 0 && html`<details><summary>${others.length} more sections</summary><ul class="shelves">${others.map((shelf) => shelfLink(shelf))}</ul></details>`}
</nav>`
}
</section>
<div class="results" data-on="results">
<div class="tabs" role="group" aria-label="Sections with results" data-tabs data-js></div>
<div class="column">
<h2 class="heard">Links</h2>
${markerFilters(site)}
<p class="status" data-status aria-live="polite" tabindex="-1">${total} links</p>
<ol data-results>${site.items.map((item) => result(item, site, places.get(item.id) ?? [], ids.get(item.id), icons?.get(item.url)))}</ol>
<div class="empty" data-empty hidden><p>Nothing found. Try fewer or shorter words.</p><button type="button" data-clear>See all the links</button></div>
<nav class="related" aria-labelledby="related" data-related data-js hidden><h2 id="related">Related sections</h2><ul></ul></nav>
<nav class="pages" aria-label="Pages of results" data-pages data-js hidden></nav>
</div>
<aside>
<h2>${site.title}</h2>
${site.description && html`<p>${site.description}</p>`}
<p class="facts">${count(site)}${shelves.length > 1 && html`<span><b>${shelves.length}</b> sections</span>`}</p>
${shelves.length > LARGEST && html`<h3>Largest sections</h3><ul>${largest.slice(0, LARGEST).map((shelf) => shelfLink(shelf, false))}</ul>`}
${repositoryLink(site)}
</aside>
</div>
</main>
</div>
<script>${raw(searchScript)}</script>`;
	},
};
