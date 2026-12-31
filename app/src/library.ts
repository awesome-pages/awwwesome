import { themes, USES, type Use } from '../../src';
import type { Suggestion } from './suggest';

/** A part of the library: the suggested themes, all of them, or one use */
export type Shelf = 'suggested' | 'all' | Use;

const LABELS: Record<Shelf, string> = {
	suggested: 'Suggested',
	all: 'All themes',
	learn: 'To learn',
	tools: 'Tools',
	long: 'Long lists',
	read: 'To read',
	fun: 'Fun',
	few: 'Few links',
	visual: 'Visual',
};

export interface Entry {
	name: string;
	/** Why it suits the list, or what the theme is */
	about: string;
}

export function entriesOf(
	shelf: Shelf,
	suggestions: Suggestion[],
	search = '',
): Entry[] {
	const reasons = new Map(
		suggestions.map(({ theme, reason }) => [theme, reason]),
	);
	const words = search.toLowerCase().split(/\s+/).filter(Boolean);
	const found = themes.filter(
		({ name, description, uses }) =>
			(shelf === 'all' ||
				(shelf === 'suggested' ? reasons.has(name) : uses.includes(shelf))) &&
			words.every((word) =>
				`${name} ${description}`.toLowerCase().includes(word),
			),
	);
	const order = [...reasons.keys()];
	if (shelf === 'suggested') {
		found.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
	}
	return found.map(({ name, description }) => ({
		name,
		about: reasons.get(name) ?? description,
	}));
}

export const shelvesFor = (suggestions: Suggestion[]) =>
	(['suggested', 'all', ...USES] as const).map((shelf) => ({
		shelf,
		label: LABELS[shelf],
		amount: entriesOf(shelf, suggestions).length,
	}));
