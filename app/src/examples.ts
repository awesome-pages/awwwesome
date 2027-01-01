import type { Draft } from './draft';
import links from './examples.json';

export interface Example {
	/** With the folder, when the list is not in the root */
	repository: string;
	theme: string;
	/** What the README does not say well */
	title: string;
	description?: string;
	/** Sections about the list itself, that would come first */
	hide?: string[];
	/** Of the theme, when its defaults are not enough */
	settings?: Record<string, unknown>;
	/** End of the address for its picture and its demo, when the first page says little */
	place?: string;
	/** Only for lists that are really published with awwwesome */
	site?: string;
	/** For what the preview cannot show, as pictures of the websites: a whole
	 * site beside this one, made by `scripts/demos.mjs` */
	demo?: boolean;
}

/**
 * One list for each theme, the first one in evidence. After a change, run
 * `node scripts/showcase.mjs` to take the pictures and count the links.
 */
export const EXAMPLES: Example[] = [
	{
		repository: 'awesome-pages/awesome-list-tools',
		theme: 'wada',
		title: 'Awesome List Tools',
		site: 'https://awesome-pages.github.io/awesome-list-tools/',
	},
	{
		repository: 'MyHoneyBadger/awesome-github-wiki',
		theme: 'guide',
		title: 'Awesome GitHub Wiki',
		description: 'Guides, tools and examples for documentation in GitHub wikis',
	},
	{
		repository: 'GoekeLab/awesome-nanopore',
		theme: 'elements',
		title: 'Awesome Nanopore',
		description: 'Software for Nanopore sequencing data',
	},
	{
		repository: 'michelpereira/awesome-open-source-games',
		theme: 'comic',
		title: 'Awesome Open Source Games',
		description: 'Games that have their source code on GitHub',
	},
	{
		repository: 'sirredbeard/awesome-wsl',
		theme: 'desktop',
		title: 'Awesome WSL',
		description: 'Information, distributions and tools for WSL',
	},
	{
		repository: 'rShetty/awesome-podcasts',
		theme: 'newspaper',
		title: 'Awesome Podcasts',
		description: 'Podcasts for software engineers',
		hide: ['Supported languages'],
	},
	{
		repository: 'rothgar/awesome-tmux',
		theme: 'terminal',
		title: 'Awesome tmux',
		description: 'Tutorials, plugins and settings for tmux',
	},
	{
		repository: 'lauthieb/awesome-storybook',
		theme: 'bento',
		title: 'Awesome Storybook',
		description: 'Resources about the Storybook ecosystem',
	},
	{
		repository: 'Siilwyn/awesome-pixel-art',
		theme: 'arcade',
		title: 'Awesome Pixel Art',
		description: 'Everything about pixel art',
	},
	{
		repository: 'klaufel/awesome-design-systems',
		theme: 'swiss',
		title: 'Awesome Design Systems',
		description:
			'Tokens, pattern libraries, tools and guides for design systems',
	},
	{
		repository: 'teles/awesome-click-and-use',
		theme: 'poster',
		title: 'Awesome Click and Use',
		site: 'https://teles.dev.br/awesome-click-and-use/',
	},
	{
		repository: 'Nriver/awesome-trilium',
		theme: 'columns',
		title: 'Awesome Trilium',
		description:
			'Themes, widgets, scripts and other extensions for Trilium Notes',
	},
	{
		repository: 'engineering-management/awesome-engineering-management',
		theme: 'board',
		title: 'Awesome Engineering Management',
		description: 'Resources about engineering management and leadership',
	},
	{
		repository: 'heynickc/awesome-ddd',
		theme: 'classic',
		title: 'Awesome Domain-Driven Design',
		description: 'Resources about DDD, CQRS, Event Sourcing and Event Storming',
		hide: ['Contents'],
	},
	{
		repository: 'ramnes/awesome-mongodb',
		theme: 'table',
		title: 'Awesome MongoDB',
	},
	{
		repository: 'preactjs/awesome-preact',
		theme: 'minimal',
		title: 'Awesome Preact',
		description: 'Resources about the Preact ecosystem',
	},
	{
		repository: 'aviaryan/awesome-no-login-web-apps',
		theme: 'toolbox',
		title: 'Awesome Web Apps',
		description: 'Web apps that work without creating an account',
	},
	{
		repository: 'teles/awesome-colors',
		theme: 'swatch',
		title: 'Awesome Colors',
		description: 'Choose colors that work in a real interface',
		settings: { palette: 'wada' },
		hide: ['Related lists', 'License'],
		site: 'https://teles.dev.br/awesome-colors/',
	},
	{
		repository: 'gbadev-org/awesome-gbadev',
		theme: 'dex',
		title: 'Awesome GBA Dev',
		description: 'Resources to make games for the Game Boy Advance',
		hide: ['Introduction'],
	},
	{
		repository: 'siboehm/awesome-learn-datascience',
		theme: 'trail',
		title: 'Data Science for Beginners',
		description: 'Resources to learn data science, in order',
	},
	{
		repository: 'dawdle-deer/awesome-learn-gamedev',
		theme: 'roadmap',
		title: 'Learn Game Development',
		description: 'Resources for game creators',
		hide: ['Contents'],
	},
	{
		repository: 'zudochkin/awesome-newsletters',
		theme: 'chat',
		title: 'Awesome Newsletters',
		description: 'The best newsletters about development',
	},
	{
		repository: 'awesome-selfhosted/awesome-selfhosted',
		theme: 'search',
		title: 'Awesome Selfhosted',
		description: 'Free software to host on your own servers',
		hide: ['List of Licenses', 'External Links'],
		place: '#q=photo',
	},
	{
		repository: 'shsfwork/awesome-inspiration',
		theme: 'moodboard',
		title: 'Design & Development Inspiration',
		description: 'Galleries of websites, components and more to get ideas from',
		// The section with most pictures in its first lines
		place: '#web',
		demo: true,
	},
	{
		repository: 'kitspace/awesome-electronics',
		theme: 'blueprint',
		title: 'Awesome Electronics',
		description: 'Resources for electronic engineers and hobbyists',
	},
	{
		repository: 'jonathandion/awesome-emails',
		theme: 'stamps',
		title: 'Awesome Emails',
		description: 'Resources to build better emails',
	},
	{
		repository: 'awesome-pages/awwwesome/tree/main/examples/profile',
		theme: 'profile',
		title: 'Awesome Pages',
		settings: { avatar: 'https://github.com/awesome-pages.png' },
	},
];

export const countOf = ({ repository }: Example): number =>
	(links as Record<string, number>)[repository] ?? 0;

export const findExample = (theme: string) =>
	EXAMPLES.find((example) => example.theme === theme);

/** Where the demo of a theme is, if there is one. */
export function demoOf(theme: string): string | undefined {
	const { demo, place = '' } = findExample(theme) ?? {};
	return demo ? `./demos/${theme}/${place}` : undefined;
}

/** What the example changes in the draft of its list. */
export const applyExample = (
	draft: Draft,
	{ theme, title, description, hide = [], settings = {} }: Example,
): Draft => ({
	...draft,
	theme,
	settings,
	title,
	description: description ?? draft.description,
	hide: [...new Set([...draft.hide, ...hide])],
});
