import type { DomainV1 } from '@awesome-pages/parser/core';
import type { Settings } from './settings';

export interface Marker {
	symbol: string;
	label?: string;
}

export interface Item {
	id: string;
	title: string;
	url: string;
	host: string;
	/** Safe: written by the parser */
	descriptionHtml: string | null;
	markers: Marker[];
	links: { title: string; url: string }[];
	/** Its section and the ones around it, from the outermost */
	sections: Section[];
}

export interface Section {
	id: string;
	title: string;
	/** Position of the outermost section, for themes that color by section */
	index: number;
}

export interface Group {
	id: string;
	title: string;
	items: Item[];
	children: Group[];
	/** Items in it and in its children */
	count: number;
}

/**
 * What a theme draws. The templates of other people read it too, as `site`,
 * so it only receives new fields: changing or removing one is a SiteV2.
 */
export interface SiteV1 {
	title: string;
	description?: string;
	language: string;
	repository?: string;
	items: Item[];
	/** The tree of sections, whatever the grouping */
	sections: Group[];
	/** What to show, already grouped and sorted. Without grouping, one group */
	groups: Group[];
	/** Markers worth filtering by */
	markers: Marker[];
}

/** The version that the themes of this package draw */
export type Site = SiteV1;

const MAX_FILTERS = 12;

/** A symbol whose label is itself is a marker that needs no explanation. */
const labelOf = (symbol: string, labels?: Record<string, string>) =>
	labels?.[symbol] === symbol ? undefined : labels?.[symbol];

/** Prepares the data of a list for any theme. Themes only have to draw it. */
export function toSite(
	domain: DomainV1,
	settings: Pick<Settings, 'groupBy' | 'sortBy'>,
	overrides: { title?: string; description?: string } = {},
): Site {
	const parents = new Map(domain.sections.map((s) => [s.id, s.parentId]));
	const known = new Map<string, Section>();
	let topLevel = 0;
	for (const { id, title, parentId } of domain.sections) {
		const index = (parentId && known.get(parentId)?.index) ?? topLevel++;
		known.set(id, { id, title, index: Number(index) });
	}

	const pathOf = (id: string): Section[] => {
		const section = known.get(id);
		if (!section) return [];
		const parent = parents.get(id);
		return [...(parent ? pathOf(parent) : []), section];
	};

	// Text without an address, such as rules for contributing, is not a link
	const items = domain.items.flatMap((item): Item[] =>
		item.url
			? [
					{
						id: item.id,
						title: item.title,
						url: item.url,
						host: new URL(item.url).hostname.replace(/^www\./, ''),
						descriptionHtml: item.descriptionHtml ?? null,
						markers: (item.markers ?? []).map((symbol) => ({
							symbol,
							label: labelOf(symbol, domain.meta.markers),
						})),
						links: item.links ?? [],
						sections: pathOf(item.sectionId),
					},
				]
			: [],
	);
	if (settings.sortBy === 'name') {
		items.sort((a, b) => a.title.localeCompare(b.title, 'en'));
	}

	const sections = toTree(domain, items);
	const markers = toFilters(items, domain.meta.markers);

	return {
		title: overrides.title ?? domain.meta.title ?? 'Links',
		description: overrides.description ?? domain.meta.description,
		language: domain.meta.language ?? 'en',
		repository: domain.meta.source.match(/^github:([^@]+)@/)?.[1],
		items,
		sections,
		groups:
			settings.groupBy === 'section'
				? sections
				: settings.groupBy === 'marker' && markers.length > 0
					? toMarkerGroups(items, markers)
					: [toGroup('all', 'All links', items)],
		markers,
	};
}

const toGroup = (
	id: string,
	title: string,
	items: Item[],
	children: Group[] = [],
): Group => ({
	id,
	title,
	items,
	children,
	count: items.length + children.reduce((sum, { count }) => sum + count, 0),
});

function toTree(domain: DomainV1, items: Item[]): Group[] {
	const own = new Map<string, Item[]>();
	for (const item of items) {
		const id = item.sections.at(-1)?.id ?? '';
		own.set(id, [...(own.get(id) ?? []), item]);
	}
	const children = new Map<string | null, DomainV1['sections']>();
	for (const section of domain.sections) {
		const parent = section.parentId ?? null;
		children.set(parent, [...(children.get(parent) ?? []), section]);
	}
	const under = (parent: string | null): Group[] =>
		(children.get(parent) ?? [])
			.map(({ id, title }) => toGroup(id, title, own.get(id) ?? [], under(id)))
			.filter(({ count }) => count > 0);
	return under(null);
}

/** The configured markers in use or, without configuration, the common ones. */
function toFilters(items: Item[], configured?: Record<string, string>) {
	const uses = new Map<string, number>();
	for (const { markers } of items) {
		for (const { symbol } of markers) {
			uses.set(symbol, (uses.get(symbol) ?? 0) + 1);
		}
	}
	if (configured) {
		return Object.entries(configured)
			.filter(([symbol]) => uses.has(symbol))
			.map(
				([symbol]): Marker => ({
					symbol,
					label: labelOf(symbol, configured),
				}),
			);
	}
	return [...uses]
		.filter(([, count]) => count > 1)
		.sort((a, b) => b[1] - a[1])
		.slice(0, MAX_FILTERS)
		.map(([symbol]): Marker => ({ symbol }));
}

/** An item with two markers belongs to both groups. */
function toMarkerGroups(items: Item[], markers: Marker[]): Group[] {
	const has = (item: Item, symbol: string) =>
		item.markers.some((marker) => marker.symbol === symbol);
	const groups = markers.map(({ symbol, label }, index) =>
		toGroup(
			`marker-${index + 1}`,
			label ?? symbol,
			items.filter((item) => has(item, symbol)),
		),
	);
	const others = items.filter(
		(item) => !markers.some(({ symbol }) => has(item, symbol)),
	);
	return others.length > 0
		? [...groups, toGroup('marker-others', 'Others', others)]
		: groups;
}
