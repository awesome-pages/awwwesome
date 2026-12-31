import type { List } from './list';

export interface Suggestion {
	theme: string;
	/** What in the list makes it a good choice */
	reason: string;
}

type Facts = Pick<List, 'title' | 'description' | 'links' | 'sections'>;

const LEARNING =
	/\b(?:learn\w*|courses?|tutorials?|stud(?:y|ies|ying)|roadmap|beginners?|curriculum|lessons?|education\w*)\b/i;
const TOOLS =
	/\b(?:tools?|toolbox|apps?|utilit(?:y|ies)|plugins?|extensions?|generators?)\b/i;
const COLORS = /\b(?:colou?rs?|palettes?)\b/i;
const READING =
	/\b(?:articles?|blogs?|books?|newsletters?|podcasts?|papers?|essays?|reading|news)\b/i;

const UPDATES =
	/\b(?:newsletters?|news|podcasts?|blogs?|jobs?|events?|conferences?)\b/i;

const AMOUNT = 3;

/** The themes that suit a list best, from what is known about it. */
export function suggestThemes(
	{ title, description, links, sections }: Facts,
	hidden: string[] = [],
): Suggestion[] {
	// The links of a subsection are also counted in the section around it
	const shown = sections.filter((section) => !hidden.includes(section.title));
	const top = shown.filter(({ depth }) => !depth).length;
	const nested = shown.length - top;
	const about = `${title} ${description}`;
	// Descriptions name many things, so only the title says that it is about one
	const isLearning = LEARNING.test(about);

	// From the most particular to the ones that suit almost any list
	const rules: [theme: string, suits: boolean, reason: string][] = [
		[
			'profile',
			links <= 15,
			`With only ${links === 1 ? '1 link' : `${links} links`}, each one can be a big button`,
		],
		[
			'swatch',
			COLORS.test(title),
			'It is about colors, and each section becomes a scale of tones',
		],
		[
			'trail',
			isLearning && links <= 100,
			'It is about learning, and visitors can mark what they already did',
		],
		[
			'roadmap',
			isLearning && nested >= 3,
			`It has ${nested} subsections, which become branches of a diagram`,
		],
		[
			'search',
			links > 500,
			`With ${links} links, it is faster to search than to scroll`,
		],
		[
			'chat',
			UPDATES.test(title),
			'It is the kind of list that keeps growing, and visitors see what is new',
		],
		[
			'newspaper',
			READING.test(title),
			'It is about things to read, as in a front page',
		],
		[
			'toolbox',
			TOOLS.test(about),
			'It is about tools, and each section gets an icon',
		],
		[
			'table',
			links > 100,
			`It has ${links} links, and rows with columns to sort are quick to scan`,
		],
		[
			'guide',
			top >= 8,
			`A side menu keeps its ${top} sections always within reach`,
		],
		[
			'roadmap',
			nested >= 6,
			`It has ${nested} subsections, which become branches of a diagram`,
		],
		[
			'board',
			top >= 3 && top <= 6 && links <= 100,
			`Its ${top} sections fit side by side, as columns`,
		],
		[
			'bento',
			top >= 3 && links <= 60,
			'It is short enough to fit in tiles, one for each section',
		],
		['classic', true, 'Cards with search and filters suit any list'],
		['guide', true, 'One line for each link is easy to read'],
		['minimal', true, 'Only text and links, for the fastest page'],
	];
	const found = new Map<string, Suggestion>();
	for (const [theme, suits, reason] of rules) {
		if (suits && !found.has(theme)) found.set(theme, { theme, reason });
	}
	return [...found.values()].slice(0, AMOUNT);
}
