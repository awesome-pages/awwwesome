import { z } from 'zod';
import { html } from '../html';
import {
	calculatedPalette,
	mostVivid,
	type Sample,
	wadaPalette,
} from '../palette';
import type { Group, Item, Site } from '../site';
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
import { word } from './suits';
import css from './swatch.css?raw';
import type { Theme } from './theme';

/** Where the colors come from. The first one is the default */
export const PALETTES = ['oklch', 'wada'] as const;

export interface SwatchSettings {
	palette: (typeof PALETTES)[number];
}

interface Swatch extends Sample {
	code: string;
}

/** Four at most, or three when that leaves no sample alone in the last row. */
const columnsFor = (size: number) =>
	[5, 6, 9].includes(size) ? 3 : Math.min(size, 4);

const itemsOf = ({ items, children }: Group): Item[] => [
	...items,
	...children.flatMap(itemsOf),
];

/** The outermost section, whatever the grouping of the page. */
const sectionOf = ({ sections }: Item) => sections[0]?.id ?? '';

/** A scale for each section, with its links in the order of the page. */
function paint(site: Site, palette: SwatchSettings['palette'], color: string) {
	const scales = new Map<string, Set<string>>(
		site.sections.map(({ id }) => [id, new Set()]),
	);
	for (const item of site.groups.flatMap(itemsOf)) {
		const id = sectionOf(item);
		scales.set(id, (scales.get(id) ?? new Set()).add(item.id));
	}
	const draw = palette === 'wada' ? wadaPalette : calculatedPalette;
	const samples = draw(
		[...scales.values()].map(({ size }) => size),
		color,
	);

	const swatches = new Map<string, Swatch>();
	const sections = new Map<string, string>();
	[...scales].forEach(([id, items], place) => {
		const scale = samples[place] ?? [];
		[...items].forEach((item, index) => {
			const sample = scale[index];
			const code = `${place + 1}.${String(index + 1).padStart(2, '0')}`;
			if (sample) swatches.set(item, { ...sample, code });
		});
		const vivid = mostVivid(scale);
		if (vivid) sections.set(id, vivid.color);
	});
	return { swatches, sections };
}

// The code and the name of the color are written by the styles, so that a
// search for "red" does not find every link with a red sample
const card = (item: Item, swatch: Swatch | undefined, site: Site) =>
	html`<li ${itemAttributes(item, site)} style="--sample:${swatch?.color}"><div class="label"><span class="code" aria-hidden="true" data-code="${swatch?.code}" ${swatch?.name && html`data-color="${swatch.name}"`}></span>${link(item, 'cover')}<p class="text">${description(item)}</p>${markerList(item)}</div></li>`;

const COLORS = word('colou?rs?|palettes?');

export const swatch: Theme<SwatchSettings> = {
	name: 'swatch',
	description: 'Paint samples, with a scale of tones for each section',
	uses: ['tools'],
	suits: [
		{
			by: 'subject',
			score: 96,
			when: ({ title, links }) => COLORS.test(title) && links <= 300,
			reason: 'It is about colors, and each section becomes a scale of tones',
		},
	],
	defaults: {
		color: '#e11d48',
		font: 'inter',
		mode: 'auto',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: { palette: z.enum(PALETTES).default(PALETTES[0]) },
	surfaces: { light: '#fafafa', dark: '#111111' },
	css,
	render: (site, { palette, color }) => {
		const { swatches, sections } = paint(site, palette, color);
		const samples = (items: Item[]) =>
			items.length > 0 &&
			html`<ul class="samples" style="--columns:${columnsFor(items.length)}">${items.map((item) => card(item, swatches.get(item.id), site))}</ul>`;
		const list = (group: Group): ReturnType<typeof html> =>
			html`${samples(group.items)}${group.children.map(
				(child) =>
					html`<section id="${child.id}" data-group><h3>${child.title}</h3>${list(child)}</section>`,
			)}`;

		return html`<header>
<div class="bar"><div class="intro"><h1>${site.title}</h1>${count(site)}${site.description && html`<p>${site.description}</p>`}</div><div class="tools">${searchField()}${repositoryLink(site)}${exportButton}${modeToggle}</div></div>
${
	site.sections.length > 1 &&
	html`<div class="strip" role="group" aria-label="Section" data-js><button type="button" data-section-filter value="" aria-pressed="true">All</button>${site.sections.map(
		({ id, title }) =>
			html`<button type="button" data-section-filter value="${id}" aria-pressed="false" style="--sample:${sections.get(id)}">${title}</button>`,
	)}</div>`
}
${markerFilters(site)}
</header>
<main>
${site.groups.map(
	(group) =>
		html`<section class="scale" id="${group.id}" data-group>${isGrouped(site) && html`<h2>${group.title} <span class="number" data-group-count>${group.count}</span></h2>`}<div class="rack">${list(group)}</div></section>`,
)}
${empty}
</main>`;
	},
};
