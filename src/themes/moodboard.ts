import { z } from 'zod';
import viewerScript from '../client/moodboard.js?raw';
import { type Html, html, raw } from '../html';
import type { Group, Item, Site } from '../site';
import css from './moodboard.css?raw';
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
import type { Preview, Theme } from './theme';

/** Of the pictures. Visitors can change it, and this is how it starts */
export const PICTURE_SIZES = ['medium', 'small', 'large'] as const;
type PictureSize = (typeof PICTURE_SIZES)[number];

export interface MoodboardSettings {
	/** How many links, from the start of the list, have their picture */
	images: number;
	/** Addresses of links that never have one */
	withoutImage: string[];
	size: PictureSize;
}

/** Links whose pages are asked at once are this many times 8 */
const TOGETHER = 4;

interface Pictures {
	previews?: Map<string, Preview>;
	favicons?: Map<string, string>;
}

const inParts = <T>(list: T[], size: number): T[][] =>
	Array.from({ length: Math.ceil(list.length / size) }, (_, index) =>
		list.slice(index * size, (index + 1) * size),
	);

/** Long names, and long words, need smaller letters to fit in a poster. */
export function letterSize(title: string): number {
	const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
	const byLength = title.length <= 12 ? 15 : title.length <= 28 ? 11 : 7.5;
	// A letter is about 0.62 of its size, in 86% of the width of the poster
	return Math.max(4, Math.min(byLength, Math.floor(86 / 0.62 / longest)));
}

const picture = (item: Item, { previews, favicons }: Pictures) => {
	const image = previews?.get(item.url);
	if (image) {
		return html`<img src="${image.path}" alt="" width="${image.width}" height="${image.height}" loading="lazy" decoding="async">`;
	}
	const icon = favicons?.get(item.url);
	return html`<span class="poster" style="--letters:${letterSize(item.title)}cqi">${icon && html`<img src="${icon}" alt="" width="20" height="20" loading="lazy" decoding="async">`}<span>${item.title}</span></span>`;
};

const card = (item: Item, site: Site, pictures: Pictures) => {
	const text = description(item);
	return html`<li ${itemAttributes(item, site)}>
<button type="button" class="picture" data-view aria-label="See ${item.title}">${picture(item, pictures)}</button>
<div class="name">${link(item, 'title')}<span class="host">${item.host}</span></div>
${text && html`<p class="text">${text}</p>`}
${markerList(item)}
</li>`;
};

const cards = (items: Item[], site: Site, pictures: Pictures): Html | false =>
	items.length > 0 &&
	html`<ul class="cards">${items.map((item) => card(item, site, pictures))}</ul>`;

/** Short sections share a row, instead of leaving most of it empty. */
const width = ({ count, children }: Group) =>
	children.length > 0 || count > 2 ? 'full' : String(count);

const arrow = (label: string, name: string, path: string) =>
	html`<button type="button" class="arrow ${name}" data-${raw(name)} aria-label="${label}"><svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;

const VISUAL = word(
	'inspirations?|galler(?:y|ies)|portfolios?|showcases?|landing pages?|web ?sites|web design|design resources|product design|templates?(?! literal)|wallpapers?|web desktops|typography|icons?|logos?|illustrations?',
);

export const moodboard: Theme<MoodboardSettings> = {
	name: 'moodboard',
	description: 'A wall with the picture of each website, to choose by the look',
	uses: ['visual', 'fun'],
	suits: [
		{
			by: 'subject',
			score: 64,
			when: ({ title, websites }) => VISUAL.test(title) && websites >= 0.6,
			reason:
				'It is about things to look at, and each website shows its picture',
		},
	],
	defaults: {
		color: '#c2410c',
		font: 'inter',
		mode: 'auto',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {
		images: z.number().int().min(0).max(2000).default(300),
		withoutImage: z.array(z.string()).default([]),
		size: z.enum(PICTURE_SIZES).default(PICTURE_SIZES[0]),
	},
	surfaces: { light: '#f6f5f2', dark: '#141413' },
	css,
	render: async (
		site,
		{ images, withoutImage, size },
		{ findFavicons, findPreviews },
	) => {
		const wanted = site.items
			.slice(0, images)
			.map(({ url }) => url)
			.filter((url) => !withoutImage.includes(url));
		const previews =
			wanted.length > 0
				? await findPreviews?.(inParts(wanted, TOGETHER), TOGETHER)
				: undefined;
		const posters = site.items.filter(({ url }) => !previews?.has(url));
		const pictures: Pictures = {
			previews,
			favicons:
				images > 0 && posters.length > 0
					? await findFavicons?.(posters)
					: undefined,
		};
		const { sections } = site;
		return html`<div class="wall" data-wall data-size="${size}">
<header>
<div class="top">
<h1>${site.title}</h1>
${searchField(`Search ${site.items.length} links`)}
<div class="sizes" role="group" aria-label="Size of the pictures" data-js>${['small', 'medium', 'large'].map((name) => html`<button type="button" data-size-of="${name}" aria-pressed="${String(name === size)}">${name}</button>`)}</div>
<div class="actions">${repositoryLink(site)}${exportButton}${modeToggle}</div>
</div>
${
	sections.length > 1 &&
	html`<div class="tabs" role="group" aria-label="Filter by section" data-js><button type="button" data-section-filter value="" aria-pressed="true">All <span>${site.items.length}</span></button>${sections.map(({ id, title, count: links }) => html`<button type="button" data-section-filter value="${id}" aria-pressed="false">${title} <span>${links}</span></button>`)}</div>`
}
</header>
<main>
<div class="intro">${site.description && html`<p>${site.description}</p>`}${count(site)}${markerFilters(site)}</div>
<div class="groups">
${site.groups.map(
	(group, index) =>
		html`<section id="${group.id}" data-group data-width="${width(group)}" style="${hue(index)}">
${isGrouped(site) && html`<h2>${group.title} <span data-group-count>${group.count}</span></h2>`}
${cards(group.items, site, pictures)}
${flattenPaths(group.children).map(
	({ id, path, items, count: links }) =>
		html`<section id="${id}" data-group><h3>${path} <span data-group-count>${links}</span></h3>${cards(items, site, pictures)}</section>`,
)}
</section>`,
)}
</div>
${empty}
</main>
<dialog class="viewer" data-viewer aria-labelledby="viewer-name">
<div class="stage">${arrow('Previous', 'previous', 'M10 3 5 8l5 5')}<div class="shown" data-shown></div>${arrow('Next', 'next', 'm6 3 5 5-5 5')}</div>
<div class="panel">
<p class="place"><span data-viewer-section></span> <span data-viewer-place></span></p>
<h2 id="viewer-name" tabindex="-1" data-viewer-name></h2>
<p class="host" data-viewer-host></p>
<div data-viewer-text></div>
<a class="visit" data-viewer-link target="_blank" rel="noopener">Visit website</a>
<button type="button" data-viewer-copy>Copy link</button>
</div>
<ul class="strip" data-strip aria-label="In this section"></ul>
<button type="button" class="close" data-close aria-label="Close">✕</button>
</dialog>
</div>
<script>${raw(viewerScript)}</script>`;
	},
};
