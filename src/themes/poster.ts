import { z } from 'zod';
import { readable, textOn } from '../color';
import { type Html, html } from '../html';
import { hexColor } from '../settings';
import type { Group, Site } from '../site';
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
import css from './poster.css?raw';
import { word } from './suits';
import type { Theme } from './theme';

/** Tomato, marigold, mint and lilac; the first band is the chosen color */
export const BANDS = ['#c8281b', '#fdbf26', '#6ee7b7', '#c4b5fd'];

const links = (group: Group, site: Site): Html =>
	html`${
		group.items.length > 0 &&
		html`<ul>${group.items.map(
			(item) =>
				html`<li ${itemAttributes(item, site)}><div>${link(item, 'cover')}<p class="text">${description(item)}</p></div>${markerList(item)}</li>`,
		)}</ul>`
	}${group.children.map(
		(child) =>
			html`<section id="${child.id}" data-group><h3>${child.title}</h3>${links(child, site)}</section>`,
	)}`;

/** Approximate width of a text in the font of the title, in capital letters. */
const widthOf = (text: string) =>
	[...text.toUpperCase()].reduce(
		(width, letter) =>
			width + (/[MW]/.test(letter) ? 1.25 : /[I\s]/.test(letter) ? 0.5 : 0.9),
		0,
	);

const CULTURE = word(
	'music|arts?(?! of)|films?|movies?|cinema|photograph(?:y|ers?)|creative|museums?|festivals?|foods?|recipes?|coffee|beer|travel|fashion|dance|theat(?:er|re)|poetry|sports?|cities',
);

export const poster: Theme<{ bands?: string[] }> = {
	name: 'poster',
	description: 'A huge title and a band of solid color for each section',
	uses: ['read'],
	suits: [
		{
			by: 'subject',
			score: 60,
			when: ({ title, links }) => CULTURE.test(title) && links <= 300,
			reason: 'Its subject deserves big titles and solid color',
		},
	],
	defaults: {
		color: '#1d4ed8',
		font: 'archivo',
		mode: 'dark',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {
		bands: z.array(hexColor).min(1).max(12).optional(),
	},
	surfaces: { light: '#f4efe4', dark: '#111111' },
	css,
	render: (site, settings) => {
		const bands = settings.bands ?? [settings.color, ...BANDS];
		// The longest word has to fit; the rest of the title may wrap
		const longest = Math.max(
			...site.title.split(/\s+/).map(widthOf),
			site.title.length <= 14 ? widthOf(site.title) : 0,
		);
		return html`<header>
<div class="bar">${count(site)}<div>${exportButton}${repositoryLink(site)}${modeToggle}</div></div>
<h1 style="--length:${longest.toFixed(2)}">${site.title}</h1>
<div class="bar">${site.description && html`<p>${site.description}</p>`}<div class="tools">${searchField()}${markerFilters(site)}</div></div>
</header>
<main>
${site.groups.map((group, index) => {
	const band = bands[index % bands.length] ?? settings.color;
	const ink = textOn(band);
	return html`<section class="band" id="${group.id}" data-group style="--band:${band};--ink:${ink};--marker:${readable(band, ink)}">${isGrouped(site) && html`<h2>${group.title} <span data-group-count>${group.count}</span></h2>`}${links(group, site)}</section>`;
})}
${empty}
</main>`;
	},
};
