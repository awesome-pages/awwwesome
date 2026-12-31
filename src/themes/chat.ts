import { z } from 'zod';
import newsScript from '../client/chat.js?raw';
import { type Html, html, raw } from '../html';
import type { Group, Item, Site } from '../site';
import css from './chat.css?raw';
import {
	count,
	description,
	empty,
	exportButton,
	flattenPaths,
	hue,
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

/**
 * The colors of the whole page, with the one for buttons and news. The first
 * one is the default. The others are in chat.css, for both modes
 */
export const CHAT_COLORS = {
	plum: '#c8382a',
	green: '#14804a',
	blue: '#1f66c7',
	mono: '#d0342c',
} as const;
export type ChatColors = keyof typeof CHAT_COLORS;

/** What is behind the messages. The first one is the default */
export const PATTERNS = ['doodles', 'none'] as const;

export interface ChatSettings {
	colors: ChatColors;
	pattern: (typeof PATTERNS)[number];
	favicons: boolean;
	/** How many links of each conversation have their preview image */
	images: number;
	/** Addresses of links that never have one */
	withoutImage: string[];
}

interface Pictures {
	favicons?: Map<string, string>;
	previews?: Map<string, Preview>;
}

/** Two letters for a section: "Getting started" is GS, and "Audio" is AU */
export function initialsOf(title: string): string {
	const words = title.match(/[\p{L}\p{N}]+/gu) ?? [];
	const [first = '#', second] = words;
	const letters = second
		? [...first].slice(0, 1).concat([...second].slice(0, 1))
		: [...first].slice(0, 2);
	return letters.join('').toUpperCase();
}

const itemsOf = ({ items, children }: Group): Item[] => [
	...items,
	...children.flatMap(itemsOf),
];

const badge = (title: string, index: number) =>
	html`<span class="badge" style="${hue(index)}" aria-hidden="true">${initialsOf(title)}</span>`;

const message = (item: Item, site: Site, pictures: Pictures) => {
	const text = description(item);
	const icon = pictures.favicons?.get(item.url);
	const image = pictures.previews?.get(item.url);
	// The conversations that are closed do not download theirs either
	const picture =
		image &&
		html`<img class="preview" src="${image.path}" alt="" width="${image.width}" height="${image.height}" loading="lazy" decoding="async">`;
	const mark =
		icon &&
		html`<img src="${icon}" alt="" width="16" height="16" loading="lazy" decoding="async">`;
	return html`<li ${itemAttributes(item, site)}><div class="bubble"><div class="card">${picture}${link(item, 'cover')}<span class="host">${mark}${item.host}</span></div>${text && html`<p class="text">${text}</p>`}${markerList(item)}</div></li>`;
};

const messages = (
	items: Item[],
	site: Site,
	pictures: Pictures,
): Html | false =>
	items.length > 0 &&
	html`<ul>${items.map((item) => message(item, site, pictures))}</ul>`;

const UPDATES = word(
	'newsletters?|news|podcasts?|jobs?|remote|events?|conferences?|weekly|communit(?:y|ies)(?![ -](?:detection|datasets))|prompts?(?![ -](?:injection|engineering))|chatgpt|chatbots?|discord|slack|telegram',
);

export const chat: Theme<ChatSettings> = {
	name: 'chat',
	description: 'Conversations with messages, which show what is new',
	uses: ['read', 'fun'],
	suits: [
		{
			by: 'subject',
			score: 70,
			when: ({ title }) => UPDATES.test(title),
			reason:
				'It is the kind of list that keeps growing, and visitors see what is new',
		},
	],
	defaults: {
		color: CHAT_COLORS.plum,
		font: 'plus-jakarta-sans',
		mode: 'auto',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {
		colors: z
			.enum(Object.keys(CHAT_COLORS) as [ChatColors, ...ChatColors[]])
			.default('plum'),
		pattern: z.enum(PATTERNS).default(PATTERNS[0]),
		favicons: z.boolean().default(false),
		images: z.number().int().min(0).max(50).default(0),
		withoutImage: z.array(z.string()).default([]),
	},
	surfaces: { light: '#ffffff', dark: '#2a1e31' },
	css,
	render: async (
		site,
		{ colors, color, pattern, favicons, images, withoutImage },
		{ findFavicons, findPreviews },
	) => {
		const wanted = site.groups.map((group) =>
			itemsOf(group)
				.map(({ url }) => url)
				.filter((url) => !withoutImage.includes(url)),
		);
		const pictures: Pictures = {
			favicons: favicons ? await findFavicons?.(site.items) : undefined,
			previews: images > 0 ? await findPreviews?.(wanted, images) : undefined,
		};
		// A color that the owner chose wins over the one of the set
		const isOwn = color.toLowerCase() !== CHAT_COLORS.plum;
		return html`<div class="chat" data-chat data-colors="${colors}" data-pattern="${pattern}"${isOwn && raw(' data-own-color')}>
<div class="list">
<header>
<h1>${site.title}</h1>
${site.description && html`<p class="about">${site.description}</p>`}
<div class="actions">${repositoryLink(site)}${exportButton}${modeToggle}</div>
${searchField('Search messages…')}
<div class="filters-row"><div class="views" role="group" aria-label="Show" data-views hidden><button type="button" data-view="all" aria-pressed="true">All</button><button type="button" data-view="new" aria-pressed="false">New <b data-news-total></b></button></div>${count(site)}${markerFilters(site)}</div>
</header>
<nav aria-label="Conversations"><ul data-entries>${site.groups.map(
			(group, index) =>
				html`<li><a href="#${group.id}" data-open>${badge(group.title, index)}<span class="entry"><b>${group.title}</b><span class="last" data-last>${itemsOf(group).at(-1)?.title}</span></span><span class="number" data-open-count>${group.count}</span><span class="unread" data-unread hidden></span></a></li>`,
		)}</ul></nav>
${empty}
</div>
<main data-talk>
${site.groups.map(
	(group, index) =>
		html`<section class="talk" id="${group.id}" data-group data-sheet>
<div class="talk-top"><button type="button" class="back" data-back data-js aria-label="Back to the conversations">←</button>${badge(group.title, index)}<div><h2 tabindex="-1">${group.title}</h2><p><span data-group-count>${group.count}</span> ${group.count === 1 ? 'link' : 'links'}</p></div></div>
<div class="messages">
${messages(group.items, site, pictures)}
${flattenPaths(group.children).map(
	({ id, path, items }) =>
		html`<section id="${id}" data-group data-part="${path}"><h3><span>${path}</span></h3>${messages(items, site, pictures)}</section>`,
)}
</div>
</section>`,
)}
<div class="next" data-next data-js hidden><button type="button"><span data-next-label></span> <b data-next-name></b> <span aria-hidden="true">→</span></button></div>
</main>
</div>
<script>${raw(newsScript)}</script>`;
	},
};
