import type { List } from './list';

export interface Suggestion {
	theme: string;
	/** What in the list makes it a good choice */
	reason: string;
}

type Facts = Pick<
	List,
	| 'title'
	| 'description'
	| 'links'
	| 'sections'
	| 'described'
	| 'papers'
	| 'websites'
>;

/** A theme, if it suits the list, and why. The best ones come first. */
type Rule = [theme: string, suits: boolean, reason: string];

const AMOUNT = 3;

const word = (words: string) => new RegExp(`\\b(?:${words})\\b`, 'i');

// "Deep learning" is a subject, and not a list to learn it
const LEARNING = word(
	'learn|(?<!(?:deep|machine|reinforcement|active)[ -])learning(?: (?:paths?|resources|materials)|$)|competitive programming|courses?|tutorials?|study|studying|roadmaps?|beginners?|curriculum|lessons?|bootcamps?|interviews?|leetcode|exercises|katas?|from scratch',
);
const TOOLS = word(
	'tools?|toolbox|toolkits?|apps?|utilit(?:y|ies)|plugins?|extensions?|add-?ons|generators?|skills|mcp(?: servers?)?|services|integrations|workflows',
);
/** "A list of free tools", but not "libraries, books, tools and talks" */
const ABOUT_TOOLS =
	/\b(?:list|collection|catalog|directory|set) of (?:[\w'/-]+ ){0,4}(?:tools|apps|applications|utilities|plugins|extensions|add-?ons|services|generators|servers)\b/i;
const COLORS = word('colou?rs?|palettes?');
const READING = word(
	'articles?|blogs?|books?|papers|essays?|reading|reads|magazines?|stories|writing|talks|presentations',
);
const UPDATES = word(
	'newsletters?|news|podcasts?|jobs?|remote|events?|conferences?|weekly|communit(?:y|ies)(?![ -](?:detection|datasets))|prompts?(?![ -](?:injection|engineering))|chatgpt|chatbots?|discord|slack|telegram',
);
const GAMES = word(
	'games?|gaming|gamedev|gameboy|gba|minecraft|roblox|pok[eé]mon|nintendo|playstation|xbox|steam|emulators?|emulation|roguelikes?|level design|godot|unity3?d?|privateservers?|chess',
);
const TERMINAL = word(
	'terminals?|shell|bash|zsh|powershell|cli|command[- ]?line|tmux|n?vim\\d*|neovim|emacs|linux|unix|bsd|dotfiles|ric(?:es|ing)|termux|(?<!growth[ -])hacking|(?<!(?:growth|indie|for)[ -])hackers?(?![ -]news)|pentest\\w*|osint|malware|exploits?|exploitation|ctfs?|reversing|reverse engineering|red team\\w*|forensics?|sysadmin|git',
);
const COMMANDS = word('command[- ]line');
const FUNNY = word(
	'comics?|manga|anime|cartoons?|memes?|funny|funniest|hilarious|jokes?|humou?r|superhero(?:es)?|weird|useless',
);
const COMPUTERS = word(
	'windows|mac ?os|mac|retro\\w*|vintage|nostalgi\\w*|ms-?dos|amiga|commodore|desktops?|operating systems?|electron',
);
const SCIENCE = word(
	'chemi\\w+|physics|biolog\\w+|bioinformatics|neuro\\w+|genom\\w+|astro\\w+|geo(?:logy|physics|science)|(?<!(?:data|computer|social)[ -])sciences?|math\\w*|(?<!post-)quantum|materials science|drug discovery',
);
const DESIGN = word(
	'(?<!(?:system|software|sliced|driven|level|game|hardware|chip|asic|api|database|material)[ -])design(?! patterns?)|designers?|typography|fonts?|icons?|logos?|illustrations?|ux|ui|svg|css',
);
const VISUAL = word(
	'inspirations?|galler(?:y|ies)|portfolios?|showcases?|landing pages?|web ?sites|web design|design resources|product design|templates?(?! literal)|wallpapers?|web desktops|typography|icons?|logos?|illustrations?',
);
const CULTURE = word(
	'music|arts?(?! of)|films?|movies?|cinema|photograph(?:y|ers?)|creative|museums?|festivals?|foods?|recipes?|coffee|beer|travel|fashion|dance|theat(?:er|re)|poetry|sports?|cities',
);
const COMPARING = word('alternatives?|comparisons?|compared?|versus|vs');

/** What the list is about. The title says it better than the description. */
function bySubject(
	{ title: name, description, links, papers = 0, websites = 0 }: Facts,
	nested: number,
): Rule[] {
	// A phrase of a long title is about something else
	const title = name.replace(/\bawesome\b/gi, ' ');
	const isLearning = LEARNING.test(title);
	const areTools = TOOLS.test(title) || ABOUT_TOOLS.test(description);
	return [
		[
			'swatch',
			COLORS.test(title) && links <= 300,
			'It is about colors, and each section becomes a scale of tones',
		],
		[
			'comic',
			FUNNY.test(title) && links <= 300,
			'It is a fun subject, and each link gets a panel of a comic book',
		],
		[
			'trail',
			isLearning && links <= 100,
			'It is about learning, and visitors can mark what they already did',
		],
		[
			'roadmap',
			isLearning && nested >= 3,
			`It is about learning, and its ${nested} subsections become a diagram`,
		],
		[
			'arcade',
			GAMES.test(title),
			'It is about games, and each section becomes a level of one',
		],
		[
			'table',
			papers >= 0.3,
			'Most of it are papers, and a table is quick to scan and to sort',
		],
		[
			'columns',
			papers >= 0.3,
			'Many papers to go through, with the details of each one at the side',
		],
		[
			'table',
			COMPARING.test(title),
			'It is about alternatives, which are easy to compare in rows',
		],
		[
			'terminal',
			TERMINAL.test(title) || COMMANDS.test(description),
			'Its visitors like the keyboard, and here it does everything',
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
		['toolbox', areTools, 'It is about tools, and each section gets an icon'],
		[
			'moodboard',
			VISUAL.test(title) && websites >= 0.6,
			'It is about things to look at, and each website shows its picture',
		],
		[
			'swiss',
			DESIGN.test(title),
			'It is about design, and this one is all grid and type',
		],
		[
			'poster',
			CULTURE.test(title) && links <= 300,
			'Its subject deserves big titles and solid color',
		],
		[
			'elements',
			SCIENCE.test(title) && links <= 300,
			'It is about science, and each link becomes an element of a table',
		],
		[
			'desktop',
			COMPUTERS.test(title),
			'It is about computers, and each section opens in a window',
		],
	];
}

/** How the list is: its size and its sections, whatever the subject. */
function byShape(
	{ links, described = 1 }: Facts,
	top: number,
	nested: number,
): Rule[] {
	const isMostlyNested = nested >= 6 && nested >= top * 2 && links <= 300;
	const diagram = `It has ${nested} subsections, which become branches of a diagram`;
	return [
		[
			'profile',
			links <= 8 || (links <= 15 && top <= 3),
			`With only ${links === 1 ? '1 link' : `${links} links`}, each one can be a big button`,
		],
		[
			'bento',
			links <= 60 && top >= 3 && top <= 9,
			'It is short enough to fit in tiles, one for each section',
		],
		['minimal', links <= 15, 'Only text and links, for a list this short'],
		[
			'board',
			top >= 3 && top <= 6 && links <= 100 && !isMostlyNested,
			`Its ${top} sections fit side by side, as columns`,
		],
		['roadmap', isMostlyNested, diagram],
		[
			'columns',
			links > 150 && described >= 0.7 && top + nested >= 8,
			`Its ${top + nested} sections, the links and the details show side by side`,
		],
		[
			'guide',
			top + nested >= 7,
			`A side menu keeps its ${top + nested} sections always within reach`,
		],
		[
			'table',
			links > 60,
			`It has ${links} links, and rows with columns to sort are quick to scan`,
		],
		['roadmap', nested >= 6 && links <= 300, diagram],
		['classic', true, 'Cards with search and filters suit any list'],
		['guide', true, 'One line for each link is easy to read'],
		['minimal', true, 'Only text and links, for the fastest page'],
	];
}

/** The themes that suit a list best, from what is known about it. */
export function suggestThemes(
	list: Facts,
	hidden: string[] = [],
): Suggestion[] {
	// The links of a subsection are also counted in the section around it
	const shown = list.sections.filter(({ title }) => !hidden.includes(title));
	const top = shown.filter(({ depth }) => !depth).length;
	const nested = shown.length - top;

	const suiting = (rules: Rule[]) => rules.filter(([, suits]) => suits);
	const subject = suiting(bySubject(list, nested));
	const shape = suiting(byShape(list, top, nested));
	const large: Rule[] =
		list.links > 500
			? [
					[
						'search',
						true,
						`With ${list.links} links, it is faster to search than to scroll`,
					],
				]
			: [];
	// One for what it is about, one for how it is, and the next best
	const order = [
		...large,
		...subject.slice(0, 1),
		...shape.slice(0, 1),
		...subject.slice(1, 2),
		...shape,
	];
	const found = new Map<string, Suggestion>();
	for (const [theme, , reason] of order) {
		if (!found.has(theme)) found.set(theme, { theme, reason });
	}
	return [...found.values()].slice(0, AMOUNT);
}
