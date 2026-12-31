/** What is known about a list, to tell which themes suit it */
export interface ListFacts {
	/** A theme gets it without the word "awesome" */
	title: string;
	/** The text under the title */
	description: string;
	links: number;
	/** Sections of the first level that are shown */
	top: number;
	/** Sections inside other sections that are shown */
	nested: number;
	/** How many of the links have a description, from 0 to 1 */
	described: number;
	/** How many of them are scientific papers, from 0 to 1 */
	papers: number;
	/** How many of them are not repositories on GitHub, from 0 to 1 */
	websites: number;
}

/** A kind of list that a theme suits, said by the theme itself */
export interface Suit {
	/** What makes it suit: something the list cannot do without, what the list
	 * is about, or how the list is, whatever the subject */
	by: 'need' | 'subject' | 'shape';
	/** From 1 to 100, and of no other theme that suits by the same thing: when
	 * several suit a list, the highest comes first. 80 or more is for a narrow
	 * subject or a rare shape, that the theme was made for, 50 to 79 for a broad
	 * subject or a common shape, and less than 50 for any list. */
	score: number;
	when(list: ListFacts): boolean;
	/** What in the list makes the theme a good choice, shown to who chooses */
	reason: string | ((list: ListFacts) => string);
}

/** The words as whole words: "tools" is not in "stools" */
export const word = (words: string) => new RegExp(`\\b(?:${words})\\b`, 'i');

// "Deep learning" is a subject, and not a list to learn it
const LEARNING = word(
	'learn|(?<!(?:deep|machine|reinforcement|active)[ -])learning(?: (?:paths?|resources|materials)|$)|competitive programming|courses?|tutorials?|study|studying|roadmaps?|beginners?|curriculum|lessons?|bootcamps?|interviews?|leetcode|exercises|katas?|from scratch',
);

/** A list to learn something from */
export const isAboutLearning = ({ title }: ListFacts) => LEARNING.test(title);

/** Enough scientific papers to be a list of them */
export const hasPapers = ({ papers }: ListFacts) => papers >= 0.3;

/** Most of the list is inside subsections, and they fit in a diagram */
export const isMostlyNested = ({ links, top, nested }: ListFacts) =>
	nested >= 6 && nested >= top * 2 && links <= 300;
