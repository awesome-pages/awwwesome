import script from '../client/dex.js?raw';
import tuxemon from '../dex-creatures.json';
import { html, raw } from '../html';
import type { Group, Item, Site } from '../site';
import css from './dex.css?raw';
import creditsCss from './dex-credits.css?raw';
import { house, houses } from './dex-houses';
import {
	count,
	description,
	empty,
	exportButton,
	flatten,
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

interface Creature {
	slug: string;
	type: string;
	shape: string;
	family: string;
	authors: string;
	credit: string;
	source?: string;
}
const creatures: Creature[] = tuxemon;

/** Links of a section and of the ones inside it, in the order of the page */
const siteItems = (group: Group): Item[] => [
	...group.items,
	...group.children.flatMap(siteItems),
];

/** One habitat for each section, in this order. They repeat in longer lists */
const HABITATS = [
	'wood',
	'water',
	'fire',
	'cosmic',
	'earth',
	'lightning',
	'metal',
	'frost',
	'venom',
	'sky',
	'shadow',
	'normal',
];

const firstWord = (title: string) =>
	title.toLowerCase().match(/[\p{L}\p{N}]+/u)?.[0] ?? '';

/** Neighbors about the same subject, such as "gsc-hub" and "GSC Indexer". */
function toSubjects(items: Item[], common: Set<string>): Item[][] {
	const subjects: Item[][] = [];
	for (const item of items) {
		const last = subjects.at(-1);
		const word = firstWord(item.title);
		const isSame =
			word.length > 2 &&
			!common.has(word) &&
			last?.[0] &&
			firstWord(last[0].title) === word;
		if (isSame) last.push(item);
		else subjects.push([item]);
	}
	return subjects;
}

/** Opens the box of each habitat, being the first one that people see */
const STARTERS = new Set(['budaye', 'axolightl', 'agnite', 'eskipup']);

/**
 * Who lives in each address, read from the page of the last build. An address
 * that is twice in the list has two creatures, in the order of the page.
 */
function readHomes(page: string): Map<string, string[]> {
	const pattern = /data-creature="([\w-]+)"[\s\S]*?data-link href="([^"]*)"/g;
	const homes = new Map<string, string[]>();
	for (const [, slug = '', address = ''] of page.matchAll(pattern)) {
		const url = address.replaceAll('&amp;', '&');
		homes.set(url, [...(homes.get(url) ?? []), slug]);
	}
	return homes;
}

/**
 * A creature for each link, of the habitat of its section while there are any.
 * Links about the same subject are a family, and the others stay beside the
 * ones with a similar body.
 */
function settle(
	groups: Group[],
	title: string,
	previous: Map<string, string[]>,
): Map<string, Creature> {
	// "SEO" does not tell apart the links of a list about SEO
	const common = new Set(title.toLowerCase().split(/[^\p{L}\p{N}]+/u));
	const homes = new Map<string, Creature>();
	let free: Creature[][] = [];
	const refill = () => {
		const families = new Map<string, Creature[]>();
		for (const creature of creatures) {
			const family = families.get(creature.family);
			if (family) family.push(creature);
			else families.set(creature.family, [creature]);
		}
		free = [...families.values()];
	};
	refill();

	// A link keeps its creature when the list changes around it
	const bySlug = new Map(creatures.map((one) => [one.slug, one]));
	const kept = new Set<Creature>();
	for (const item of groups.flatMap(siteItems)) {
		if (homes.has(item.id)) continue;
		const creature = bySlug.get(previous.get(item.url)?.shift() ?? '');
		if (!creature || kept.has(creature)) continue;
		homes.set(item.id, creature);
		kept.add(creature);
	}
	free = free
		.map((family) => family.filter((creature) => !kept.has(creature)))
		.filter(({ length }) => length > 0);

	groups.forEach((group, index) => {
		const habitat = HABITATS[index % HABITATS.length];
		const isLocal = ([first]: Creature[]) => first?.type === habitat;
		const subjects = toSubjects(
			siteItems(group).filter(({ id }) => !homes.has(id)),
			common,
		);
		// The larger subjects choose first, the smallest family where they fit
		const large = subjects
			.filter(({ length }) => length > 1)
			.sort((a, b) => b.length - a.length);
		for (const subject of large) {
			// More links than the largest family has: they are two families
			for (let from = 0; from < subject.length; ) {
				const missing = subject.length - from;
				const families = free
					.filter((family) => isLocal(family) && family.length > 1)
					.sort((a, b) => a.length - b.length);
				const family =
					families.find(({ length }) => length >= missing) ?? families.at(-1);
				if (!family) break;
				free.splice(free.indexOf(family), 1);
				for (const creature of family.slice(0, missing)) {
					homes.set((subject[from++] as Item).id, creature);
				}
			}
		}

		const rest = siteItems(group).filter(({ id }) => !homes.has(id));
		const isStarter = (family: Creature[]) =>
			family.some(({ slug }) => STARTERS.has(slug));
		const chosen: Creature[][] = [];
		for (let missing = rest.length; missing > 0; ) {
			if (free.length === 0) refill();
			const [local] = free
				.filter(isLocal)
				.sort(
					(a, b) =>
						Number(isStarter(b)) - Number(isStarter(a)) || a.length - b.length,
				);
			const family = local ?? (free.at(-1) as Creature[]);
			free.splice(free.indexOf(family), 1);
			chosen.push(family.slice(0, missing));
			missing -= family.length;
		}
		const shape = ([first]: Creature[]) => first?.shape ?? '';
		const settled = chosen
			.sort(
				(a, b) =>
					Number(isStarter(b)) - Number(isStarter(a)) ||
					shape(a).localeCompare(shape(b)),
			)
			.flat();
		rest.forEach((item, position) => {
			homes.set(item.id, settled[position] as Creature);
		});
	});
	return homes;
}

const number = (value: number) => String(value).padStart(3, '0');

/** A disc of ground made of square pixels */
const platform = (() => {
	const [width, height] = [88, 18];
	const rows = (inset: number, top: number, tall: number) =>
		Array.from({ length: tall }, (_, y) => {
			const t = (y + 0.5) / (tall / 2) - 1;
			const half = Math.round((width / 2 - inset) * Math.sqrt(1 - t * t));
			return `<rect x="${width / 2 - half}" y="${y + top}" width="${half * 2}" height="1"/>`;
		}).join('');
	return raw(
		`<svg class="platform" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges" aria-hidden="true"><g class="edge">${rows(0, 0, height)}</g><g class="top">${rows(2, 1, height - 4)}</g><g class="shine">${rows(12, 3, height - 9)}</g></svg>`,
	);
})();

/** The credits that the licenses ask for, only of the creatures in the page */
function creditsPage(used: Creature[]): string {
	const linked = (text: string) =>
		text
			.split(/(https?:\/\/[^\s()]+[^\s().,])/)
			.map((part, index) =>
				index % 2 ? html`<a href="${part}">${part}</a>` : part,
			);
	const name = (slug: string) =>
		slug.replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase());
	return html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Credits of the creatures</title>
<style>${raw(creditsCss)}</style>
</head>
<body>
<h1>Credits of the creatures</h1>
<p><a href="./">Back to the list</a></p>
<p>The drawings are from <a href="https://www.tuxemon.org">Tuxemon</a>, an open source game, and were not changed. Unless noted below, they are under the license of the <a href="https://wiki.tuxemon.org">Tuxemon wiki</a>, <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.</p>
<ul>
<li><i style="width:32px;margin:0 16px;background:url(creatures/walker.png) -32px 0/96px 256px"></i><div><h2>The explorer</h2><p>Drawn by <a href="https://opengameart.org/users/pboop">pboop</a> for the character <a href="https://wiki.tuxemon.org/Cat_Girl">Cat Girl</a>.</p></div></li>
${used.map(
	({ slug, authors, credit, source }) =>
		html`<li><i style="background:url(creatures/${slug}.png)"></i><div><h2><a href="https://wiki.tuxemon.org/${name(slug).replaceAll(' ', '_')}">${name(slug)}</a></h2><p>${linked(credit)}</p><p>By ${authors}${source && html`. <a href="${source}">Original</a>`}</p></div></li>`,
)}
</ul>
</body>
</html>
`.value;
}

export const dex: Theme = {
	name: 'dex',
	description: 'Creatures to discover, for lists of up to 150 links',
	uses: ['fun'],
	// Nothing in a list asks for it: it is for who wants it
	suits: [],
	defaults: {
		color: '#e4572e',
		font: 'nunito',
		mode: 'auto',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	display: 'press-start-2p',
	surfaces: { light: '#fbfaf2', dark: '#1d2436' },
	css,
	files: (page) => {
		const used = new Set(
			[...page.matchAll(/data-creature="([\w-]+)"/g)].map(([, slug]) => slug),
		);
		return [
			{ path: 'creatures/walker.png' },
			...[...used].map((slug) => ({ path: `creatures/${slug}.png` })),
			{
				path: 'credits.html',
				content: creditsPage(creatures.filter(({ slug }) => used.has(slug))),
			},
		];
	},
	render: async (site: Site, _settings, { previousPage, base = '' }) => {
		const sprite = ({ slug }: Creature, className = 'sprite') =>
			html`<span class="${className}" style="background-image:url(${base}creatures/${slug}.png)" aria-hidden="true"></span>`;

		const homes = settle(
			site.groups,
			site.title,
			readHomes((await previousPage?.()) ?? ''),
		);
		const numbers = new Map(
			[...new Set(site.groups.flatMap(siteItems).map(({ id }) => id))].map(
				(id, index) => [id, index + 1],
			),
		);
		const total = numbers.size;

		const card = (item: Item, group: Group) => {
			const creature = homes.get(item.id) as Creature;
			const id = number(numbers.get(item.id) ?? 0);
			return html`<li ${itemAttributes(item, site)} data-creature="${creature.slug}">
${sprite(creature)}
<span class="id">${id}</span>
${link(item, 'cover')}
<p class="text">${description(item)}</p>
<span class="symbols" aria-hidden="true">${item.markers.map(({ symbol }) => symbol).join(' ')}</span>
<div class="detail" data-detail>
<div class="scene ${habitatOf(site.groups.indexOf(group))}">
${platform}${sprite(creature, 'sprite big')}<span class="sparkles" aria-hidden="true"></span>
<div class="plate"><p class="plate-name">${item.title}</p><p class="plate-row"><span>No. ${id}</span><span class="state"></span></p></div>
</div>
<div class="talk"><p class="appeared">${item.title} appeared!</p>${item.descriptionHtml && html`<p class="talk-text">${description(item)}</p>`}${markerList(item)}<p class="host">${item.host}</p></div>
</div>
</li>`;
		};

		const box = (group: Group, index: number) => {
			const items = siteItems(group);
			const [first, last] = [items[0], items.at(-1)].map((item) =>
				number(numbers.get(item?.id ?? '') ?? 0),
			);
			const [previous, next] = [site.groups[index - 1], site.groups[index + 1]];
			return html`<section id="${group.id}" class="box ${habitatOf(index)}" data-group>
${
	isGrouped(site) &&
	html`<div class="ribbon">
${previous ? html`<a class="turn" href="#${previous.id}" aria-label="Previous: ${previous.title}">◀</a>` : html`<span class="turn"></span>`}
<div><h2>${group.title}</h2><p><span>${first}–${last}</span> <span class="found" data-js><span data-found-in>0</span>/${items.length} found</span><span class="complete"> ★ Complete!</span></p></div>
${next ? html`<a class="turn" href="#${next.id}" aria-label="Next: ${next.title}">▶</a>` : html`<span class="turn"></span>`}
</div>`
}
<div class="wall">${flatten([group]).map(
				(part) =>
					part.items.length > 0 &&
					html`${part.depth > 0 && html`<h3>${part.title}</h3>`}<ul class="creatures">${part.items.map((item) => card(item, group))}</ul>`,
			)}</div>
</section>`;
		};

		return html`<div class="game">
<header>
<div class="title"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="progress" data-js><span class="tag">Found</span><span class="bar"><span data-found-bar></span></span><span class="numbers"><span data-found-total>0</span>/${total}</span></div>
<div class="actions">${repositoryLink(site)}${exportButton}<button type="button" class="sounds" data-sounds data-js aria-pressed="false" aria-label="Sounds" title="Sounds"><svg viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="M1 6h3v-1h1v-1h1v-1h1v-1h1v12h-1v-1h-1v-1h-1v-1h-1v-1h-3z"/><path class="on" d="M10 6h1v4h-1zM12 4h1v8h-1z"/><path class="off" d="M10 6h1v1h1v1h1v-1h1v-1h1v1h-1v1h-1v1h1v1h1v1h-1v-1h-1v-1h-1v1h-1v1h-1v-1h1v-1h1v-1h-1v-1h-1z"/></svg></button>${modeToggle}</div>
</header>
<div class="trail" data-trail data-js aria-hidden="true" style="--posts:${site.groups.length}">${houses}${
			isGrouped(site) &&
			site.groups.map(
				(group, index) =>
					html`<a class="post ${habitatOf(index)}" href="#${group.id}" tabindex="-1" title="${group.title}" style="--at:${(index + 1) / site.groups.length}" data-post="${group.id}">${house(index)}</a>`,
			)
		}<span class="walker" style="background-image:url(${base}creatures/walker.png)"></span></div>
<div class="columns">
<main>
<div class="tools">${searchField('Search by name or subject…')}${count(site)}
<div class="states" role="group" aria-label="Show" data-js>${(
			[
				['all', 'All', total],
				['found', 'Found', 0],
				['missing', 'To find', total],
			] as const
		).map(
			([value, label, amount]) =>
				html`<button type="button" data-state="${value}" aria-pressed="${String(value === 'all')}">${label} <b>${amount}</b></button>`,
		)}</div></div>
${markerFilters(site)}
${
	isGrouped(site) &&
	html`<nav aria-label="Sections"><ul>${site.groups.map((group, index) => {
		const first = siteItems(group)[0];
		const creature = first && homes.get(first.id);
		return html`<li class="${habitatOf(index)}"><a href="#${group.id}" data-nav>${creature && sprite(creature, 'face')}<span>${group.title}</span><b>${group.count}</b></a></li>`;
	})}</ul></nav>`
}
${site.groups.map(box)}
${empty}
<footer><p>Creatures from <a href="https://www.tuxemon.org">Tuxemon</a>, drawn by its contributors. <a href="credits.html">See who drew each one</a>.</p></footer>
</main>
<aside aria-label="Selected link">
<div class="pane" data-pane data-js></div>
<div class="menu" data-js><p>What will you do?</p>
<div class="options" data-options><a class="visit" data-visit href="#" target="_blank" rel="noopener">Visit</a><button type="button" data-step="1">Next</button><button type="button" data-step="0">Surprise</button><button type="button" data-step="-1">Go back</button></div></div>
</aside>
</div>
</div>
<script>${raw(script)}</script>`;
	},
};

const habitatOf = (index: number) =>
	`habitat ${HABITATS[index % HABITATS.length]} wall-${index % 4}`;
