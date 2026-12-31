import { type Html, html, raw } from './html';

/** Shapes of a drawing of 24 by 24, from Lucide (ISC), by name of the icon */
export type Icons = Record<string, [string, Record<string, string>][]>;

/** What to write instead of a name, for a section without an icon */
export const NO_ICON = 'none';

/** They are many, so only the pages that draw icons load them. */
export async function loadIcons(): Promise<Icons> {
	const [{ default: nodes }, { default: aliases }] = await Promise.all([
		import('lucide-static/icon-nodes.json'),
		import('./icon-aliases.json'),
	]);
	const icons = nodes as unknown as Icons;
	const former = Object.entries(aliases).map(([name, current]) => [
		name,
		icons[current],
	]);
	return { ...icons, ...Object.fromEntries(former) };
}

export const hasIcon = (icons: Icons, name: string) =>
	Object.hasOwn(icons, name);

export const shapesOf = (icons: Icons, name: string): Html =>
	raw(
		(icons[name] ?? [])
			.map(
				([shape, attributes]) =>
					`<${shape} ${Object.entries(attributes)
						.map(([key, value]) => `${key}="${value}"`)
						.join(' ')}/>`,
			)
			.join(''),
	);

/** Each drawing goes once in the page, however many times it is used. */
export const iconSheet = (icons: Icons, names: Iterable<string>) =>
	html`<!-- Icons: Lucide, ISC License, https://lucide.dev/license --><svg width="0" height="0" class="icon-sheet" aria-hidden="true">${[
		...names,
	].map(
		(name) =>
			html`<symbol id="icon-${name}" viewBox="0 0 24 24">${shapesOf(icons, name)}</symbol>`,
	)}</svg>`;

export const drawIcon = (name: string) =>
	html`<svg class="icon" width="24" height="24" aria-hidden="true"><use href="#icon-${name}"/></svg>`;

/** Words of the titles of sections, in the singular, and what stands for them */
const WORDS: Record<string, string> = {
	...list('sparkles', 'ai artificial llm prompt magic'),
	...list('bot', 'chatbot bot agent robot'),
	...list('brain', 'brain intelligence learning ml psychology'),
	...list('palette', 'color colour palette theme paint'),
	...list('pen-tool', 'design graphic drawing draw vector logo ui ux'),
	...list('braces', 'css json yaml xml'),
	...list('code', 'code coding html programming snippet developer development'),
	...list('square-terminal', 'terminal repl shell cli console command bash'),
	...list('regex', 'regex regexp regular'),
	...list('database', 'data database sql storage dataset'),
	...list('chart-column', 'chart graph visualization analytics statistic'),
	...list('workflow', 'diagram flowchart workflow automation uml'),
	...list('image', 'image picture svg wallpaper'),
	...list('camera', 'photo photography camera screenshot'),
	...list('shapes', 'icon shape emoji illustration'),
	...list('type', 'text typography font typeface string writing'),
	...list(
		'file-text',
		'document pdf markdown note notepad editor documentation',
	),
	...list('refresh-cw', 'converter conversion convert transform'),
	...list('files', 'file'),
	...list('book-open', 'guide book tutorial documentation reading wiki'),
	...list('newspaper', 'article blog news newsletter magazine'),
	...list('graduation-cap', 'course education study school training teaching'),
	...list('list-checks', 'productivity task todo checklist planning'),
	...list('calendar', 'calendar event conference schedule date'),
	...list('timer', 'time timer clock pomodoro'),
	...list('search', 'search seo'),
	...list('globe', 'web website browser internet domain'),
	...list('network', 'network networking api http dns'),
	...list('server', 'server hosting backend devops infrastructure'),
	...list('cloud', 'cloud serverless'),
	...list('container', 'docker container kubernetes'),
	...list('video', 'recording video screencast streaming'),
	...list('film', 'movie film animation cinema'),
	...list('eighth-notes', 'music audio sound song'),
	...list('mic-signal', 'podcast radio'),
	...list('gamepad-2', 'game gaming'),
	...list('shield', 'security privacy cryptography'),
	...list('key-round', 'password authentication auth login'),
	...list('test-tube', 'test testing'),
	...list('bug', 'bug debugging debug'),
	...list('gauge', 'performance speed benchmark monitoring'),
	...list('person-wheelchair-mobility', 'accessibility a11y'),
	...list('smartphone', 'mobile phone android ios app application'),
	...list('puzzle', 'plugin extension addon integration widget'),
	...list('package', 'package library framework module dependency'),
	...list('layout-template', 'template layout boilerplate component'),
	...list('git-branch', 'git version'),
	...list('users', 'community people team social forum'),
	...list('message-circle', 'communication chat messaging message discussion'),
	...list('mail', 'email mail'),
	...list('wallet', 'finance money budget payment'),
	...list('briefcase', 'business job career work'),
	...list('shopping-cart', 'shopping shop store ecommerce'),
	...list('map', 'map geography location'),
	...list('plane', 'travel trip'),
	...list('utensils', 'food recipe cooking restaurant'),
	...list('heart-pulse', 'health medicine fitness'),
	...list('flask-conical', 'science chemistry experiment research'),
	...list('calculator', 'math calculator mathematics'),
	...list('languages', 'language translation dictionary'),
	...list('folder', 'project example'),
	...list('wrench', 'tool utility toolbox helper'),
	...list('library', 'resource collection'),
	...list('ellipsis', 'other miscellaneous misc more uncategorized'),
};

function list(icon: string, words: string) {
	return Object.fromEntries(words.split(' ').map((word) => [word, icon]));
}

/** What to offer before anything is searched for. */
export const COMMON_ICONS = [...new Set(Object.values(WORDS))];

const singular = (word: string) =>
	word.replace(/ies$/, 'y').replace(/([^s])s$/, '$1');

/** The icon of the first word of a title that has one. */
export function suggestIcon(title: string): string | undefined {
	const words = title.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
	for (const word of words) {
		for (const known of [word, singular(word)]) {
			if (Object.hasOwn(WORDS, known)) return WORDS[known];
		}
	}
	return undefined;
}

/** A title as people write it: capitals, spaces and emojis do not matter. */
const plain = (title: string) =>
	title
		.toLowerCase()
		.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')
		.replace(/\s+/g, ' ')
		.trim();

/** Finds what the owner chose for a section: an icon, "none" or nothing. */
export function chosenIcon(chosen: Record<string, string>, title: string) {
	return (
		chosen[title] ??
		Object.entries(chosen).find(([key]) => plain(key) === plain(title))?.[1]
	);
}
