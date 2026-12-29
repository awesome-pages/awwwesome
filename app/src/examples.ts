import type { Draft } from './draft';
import links from './examples.json';

export interface Example {
	repository: string;
	theme: string;
	/** What the README does not say well */
	title: string;
	description?: string;
	/** Sections about the list itself, that would come first */
	hide?: string[];
	/** Only for lists that are really published with awwwesome */
	site?: string;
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
		repository: 'veggiemonk/awesome-docker',
		theme: 'guide',
		title: 'Awesome Docker',
	},
	{
		repository: 'mbiesiad/awesome-astronomy',
		theme: 'elements',
		title: 'Awesome Astronomy',
		description: 'Astronomy resources, from software to observatories',
		hide: ['Translations'],
	},
	{
		repository: 'hzoo/awesome-gametalks',
		theme: 'comic',
		title: 'Awesome Game Talks',
		description: 'Talks about how games are made',
	},
	{
		repository: '0PandaDEV/awesome-windows',
		theme: 'desktop',
		title: 'Awesome Windows',
		description: 'The best applications and tools for Windows',
	},
	{
		repository: 'sbilly/awesome-security',
		theme: 'newspaper',
		title: 'Awesome Security',
		hide: ['Awesome Security'],
	},
	{
		repository: 'alebcay/awesome-shell',
		theme: 'terminal',
		title: 'Awesome Shell',
	},
	{
		repository: 'vuejs/awesome-vue',
		theme: 'bento',
		title: 'Awesome Vue.js',
		description: 'A curated list of awesome things related to Vue.js',
		hide: ['awesome-vue'],
	},
	{
		repository: 'Siilwyn/awesome-pixel-art',
		theme: 'arcade',
		title: 'Awesome Pixel Art',
		description: 'Everything about pixel art',
	},
	{
		repository: 'teles/awesome-seo',
		theme: 'swiss',
		title: 'Awesome SEO',
	},
	{
		repository: 'ad-si/awesome-lego',
		theme: 'poster',
		title: 'Awesome LEGO',
	},
	{
		repository: 'sindresorhus/awesome-nodejs',
		theme: 'columns',
		title: 'Awesome Node.js',
		description: 'Delightful Node.js packages and resources',
	},
	{
		repository: 'viatsko/awesome-vscode',
		theme: 'board',
		title: 'Awesome VS Code',
		description: 'Packages and resources for Visual Studio Code',
	},
	{
		repository: 'sindresorhus/awesome-electron',
		theme: 'classic',
		title: 'Awesome Electron',
	},
	{
		repository: 'ziadoz/awesome-php',
		theme: 'table',
		title: 'Awesome PHP',
	},
	{
		repository: 'avelino/awesome-go',
		theme: 'minimal',
		title: 'Awesome Go',
		description: 'Go frameworks, libraries and software',
	},
];

export const countOf = ({ repository }: Example): number =>
	(links as Record<string, number>)[repository] ?? 0;

export const findExample = (theme: string) =>
	EXAMPLES.find((example) => example.theme === theme);

/** What the example changes in the draft of its list. */
export const applyExample = (
	draft: Draft,
	{ theme, title, description, hide = [] }: Example,
): Draft => ({
	...draft,
	theme,
	settings: {},
	title,
	description: description ?? draft.description,
	hide: [...new Set([...draft.hide, ...hide])],
});
