import { type ListFacts, type Suit, type Theme, themes } from '../../src';
import type { List } from './list';

export interface Suggestion {
	theme: string;
	/** What in the list makes it a good choice */
	reason: string;
}

type Counted = Pick<
	List,
	| 'title'
	| 'description'
	| 'links'
	| 'sections'
	| 'described'
	| 'papers'
	| 'websites'
>;

const AMOUNT = 3;

/** What the themes ask about a list, without the sections that are hidden. */
export function factsOf(list: Counted, hidden: string[] = []): ListFacts {
	// The links of a subsection are also counted in the section around it
	const shown = list.sections.filter(({ title }) => !hidden.includes(title));
	const top = shown.filter(({ depth }) => !depth).length;
	return {
		title: list.title,
		description: list.description,
		links: list.links,
		top,
		nested: shown.length - top,
		described: list.described ?? 1,
		papers: list.papers ?? 0,
		websites: list.websites ?? 0,
	};
}

/**
 * The themes that suit a list best. Each theme says which lists it suits, and
 * how sure it is: nothing here knows a theme by its name. Without some of the
 * themes, it tells what they change.
 */
export function suggestFor(
	facts: ListFacts,
	among: Theme[] = themes,
): Suggestion[] {
	// It is in almost every title, and says nothing about the list
	const list = { ...facts, title: facts.title.replace(/\bawesome\b/gi, ' ') };
	const suiting = (by: Suit['by']) =>
		among
			.flatMap(({ name, suits }) => suits.map((suit) => ({ name, suit })))
			.filter(({ suit }) => suit.by === by && suit.when(list))
			.sort((one, other) => other.suit.score - one.suit.score);
	const subject = suiting('subject');
	const shape = suiting('shape');
	// What it cannot do without, one for what it is about, one for how it is,
	// and the next best
	const order = [
		...suiting('need'),
		...subject.slice(0, 1),
		...shape.slice(0, 1),
		...subject.slice(1, 2),
		...shape,
	];
	const found = new Map<string, Suggestion>();
	for (const { name, suit } of order) {
		if (found.has(name)) continue;
		const { reason } = suit;
		found.set(name, {
			theme: name,
			reason: typeof reason === 'string' ? reason : reason(list),
		});
	}
	return [...found.values()].slice(0, AMOUNT);
}

/** The same, for a list as it was read. */
export const suggestThemes = (list: Counted, hidden?: string[]) =>
	suggestFor(factsOf(list, hidden));
