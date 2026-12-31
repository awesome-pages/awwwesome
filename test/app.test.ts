import { existsSync, readFileSync } from 'node:fs';
import { parseMarkdown } from '@awesome-pages/parser/core';
import { JSDOM } from 'jsdom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { parse } from 'yaml';
import { readAddress } from '../app/src/address';
import {
	findDuplicates,
	isPublic,
	readBookmarks,
	toMarkdown,
	within,
} from '../app/src/bookmarks';
import { draftToYaml, startDraft } from '../app/src/draft';
import { applyExample, countOf, demoOf, EXAMPLES } from '../app/src/examples';
import { addressToAdd, siteAddress } from '../app/src/github';
import { entriesOf, type Shelf, shelvesFor } from '../app/src/library';
import { describeList, loadList, readDraft, readLegend } from '../app/src/list';
import { suggestFor, suggestThemes } from '../app/src/suggest';
import {
	OTHER_WORKFLOW_FILE,
	WORKFLOW_FILE,
	writeWorkflow,
} from '../app/src/workflow';
import { readConfig, renderSite, themes } from '../src';
import CHECKED from './checked-lists.json';

beforeAll(() => {
	globalThis.DOMParser = new JSDOM('').window.DOMParser;
});

afterEach(() => vi.unstubAllGlobals());

/** Answers with the given files, and with 404 for all the others */
const serve = (files: Record<string, string | number | object>) =>
	vi.stubGlobal('fetch', async (url: string) => {
		const file = files[url];
		if (file === 0) throw new TypeError('Failed to fetch');
		if (typeof file === 'number') return new Response('', { status: file });
		if (file === undefined) return new Response('', { status: 404 });
		return new Response(typeof file === 'string' ? file : JSON.stringify(file));
	});

const FILE = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
    <DT><H3 ADD_DATE="1" PERSONAL_TOOLBAR_FOLDER="true">Bookmarks bar</H3>
    <DL><p>
        <DT><H3>Design</H3>
        <DL><p>
            <DT><A HREF="https://a.dev/">A &amp; [B] *x*</A>
            <DD>Some_text_here
            <DT><H3>Color</H3>
            <DL><p>
                <DT><A HREF="https://c.dev/x_(y)?a=1&amp;b=2">C</A>
            </DL><p>
            <DT><A HREF="http://www.a.dev">A again</A>
        </DL><p>
        <DT><A HREF="https://loose.dev">Loose</A>
        <DT><A HREF="http://localhost:3000">Local</A>
        <DT><A HREF="javascript:alert(1)">Bookmarklet</A>
    </DL><p>
</DL><p>`;

const everything = () => {
	const collection = readBookmarks(FILE);
	return {
		...collection,
		links: collection.links.map((link) => ({ ...link, included: true })),
	};
};

describe('bookmarks', () => {
	it('should read folders and links, starting with none included', () => {
		const { folders, links, skipped } = readBookmarks(FILE);

		expect(folders.map(({ title, depth }) => [title, depth])).toEqual([
			['Design', 0],
			['Color', 1],
			['Others', 0],
		]);
		expect(links.map(({ title, folder }) => [title, folder])).toEqual([
			['A & [B] *x*', 'f0'],
			['C', 'f1'],
			['A again', 'f0'],
			['Loose', 'f2'],
		]);
		expect(links[0]?.description).toBe('Some_text_here');
		expect(links.some(({ included }) => included)).toBe(false);
		expect(skipped).toBe(2);
		expect([...within(folders, 'f0')]).toEqual(['f0', 'f1']);
	});

	it.each([
		['https://example.com', true],
		['http://192.168.0.1/admin', false],
		['http://router/', false],
		['https://user:secret@example.com', false],
		['chrome://settings', false],
		['file:///Users/me/a.pdf', false],
	])('should tell whether %s is public', (url, expected) => {
		expect(isPublic(url)).toBe(expected);
	});

	it('should find repeated addresses', () => {
		expect(
			findDuplicates(everything().links).map((group) =>
				group.map(({ title }) => title),
			),
		).toEqual([['A & [B] *x*', 'A again']]);
	});

	it('should write a list that the parser reads back unchanged', async () => {
		const markdown = toMarkdown('My <list>', everything());
		const { meta, sections, items } = await parseMarkdown(markdown, {
			source: 'local:README.md',
		});

		expect(meta.title).toBe('My <list>');
		expect(sections.map(({ title, depth }) => [title, depth])).toEqual([
			['Design', 0],
			['Color', 1],
			['Others', 0],
		]);
		expect(
			items.map(({ title, url, description }) => [title, url, description]),
		).toEqual([
			['A & [B] *x*', 'https://a.dev/', 'Some_text_here'],
			['A again', 'http://www.a.dev', null],
			['C', 'https://c.dev/x_%28y%29?a=1&b=2', null],
			['Loose', 'https://loose.dev', null],
		]);
	});

	it('should read back what the site exports', async () => {
		const collection = everything();
		collection.links = collection.links.slice(0, 2);
		const { html } = await renderSite(
			toMarkdown('L', collection),
			readConfig(''),
			'local:README.md',
		);
		expect(html).toContain('A &amp; [B] *x*');
	});
});

describe('addresses', () => {
	const RAW = 'https://raw.githubusercontent.com/o/r';

	it.each([
		'teles/awesome-seo',
		'github.com/teles/awesome-seo',
		'https://github.com/teles/awesome-seo/',
		'https://www.github.com/teles/awesome-seo/issues/3?a=1#x',
		'git@github.com:teles/awesome-seo.git',
	])('should understand the repository in %s', (input) => {
		expect(readAddress(input)).toEqual({
			id: 'teles/awesome-seo',
			repository: 'teles/awesome-seo',
			isFile: false,
			places: [{ ref: 'HEAD', path: '' }],
		});
	});

	it.each([
		['o/r/docs', 'o/r/docs', false, ['HEAD:docs']],
		['o/r/docs/list.md', 'o/r/docs/list.md', true, ['HEAD:docs/list.md']],
		[
			'https://github.com/o/r/tree/main/docs',
			'o/r/tree/main/docs',
			false,
			['main:docs', 'main/docs:'],
		],
		[
			'github.com/o/r/blob/main/a%20b/list.md?plain=1#L3',
			'o/r/blob/main/a%20b/list.md',
			true,
			['main:a b/list.md', 'main/a b:list.md'],
		],
		[
			`${RAW}/refs/heads/main/list.md`,
			'o/r/blob/main/list.md',
			true,
			['main:list.md'],
		],
	])('should understand the place in %s', (input, id, isFile, places) => {
		const address = readAddress(input);
		if (!('places' in address)) throw new Error('not on GitHub');

		expect(address).toMatchObject({ id, isFile });
		expect(address.places.map(({ ref, path }) => `${ref}:${path}`)).toEqual(
			places,
		);
		// The route is read again when the page reloads
		expect(readAddress(id)).toEqual(address);
	});

	it('should accept files of other websites', () => {
		expect(readAddress('example.com/a/list.md#top')).toEqual({
			id: 'https://example.com/a/list.md',
			url: 'https://example.com/a/list.md',
		});
	});

	it.each([
		'',
		'teles',
		'an awesome list',
		'https://',
		'https://example.com',
		'https://github.com/teles',
		'https://github.com/o/r/blob/main',
		'ftp://example.com/list.md',
		'javascript:alert(1)',
		'o/r/%E0%A4%A',
	])('should say that "%s" is not valid', (input) => {
		expect(() => readAddress(input)).toThrow(
			expect.objectContaining({ kind: 'address' }),
		);
	});
});

describe('loading', () => {
	const RAW = 'https://raw.githubusercontent.com/o/r';
	const API = 'https://api.github.com/repos/o/r';
	const TEXT = '# L\n## S\n- [A](https://a.dev) - One\n- [B](b.md) - Two\n';

	const load = async (input: string) => loadList(readAddress(input));

	it('should read the README of a folder and point the file to it', async () => {
		serve({
			[`${RAW}/main/docs/README.md`]: TEXT,
			[API]: { default_branch: 'main' },
		});
		const list = await load('https://github.com/o/r/tree/main/docs');

		expect(list).toMatchObject({
			address: 'o/r/tree/main/docs',
			repository: 'o/r',
			branch: 'main',
			path: 'docs/README.md',
			source: 'github:o/r@main:docs/README.md',
			hasFile: false,
		});
		expect(draftToYaml(startDraft(list), list)).toContain(
			'source: docs/README.md',
		);
	});

	it('should find a file in a branch with slashes', async () => {
		serve({
			[`${API}/git/matching-refs/heads/feat`]: [{ ref: 'refs/heads/feat/x' }],
			[`${RAW}/feat/x/list.md`]: TEXT,
		});

		expect(await load('github.com/o/r/blob/feat/x/list.md')).toMatchObject({
			branch: 'feat/x',
			path: 'list.md',
		});
	});

	it('should find a README with another name', async () => {
		serve({
			[`${API}/readme/docs?ref=HEAD`]: { path: 'docs/readme.markdown' },
			[`${RAW}/HEAD/docs/readme.markdown`]: TEXT,
		});

		expect(await load('o/r/docs')).toMatchObject({
			path: 'docs/readme.markdown',
		});
	});

	it('should start from the list that the repository already uses', async () => {
		serve({
			[`${RAW}/HEAD/README.md`]: '# Not a list',
			[`${RAW}/HEAD/awwwesome.yml`]: 'source: list.md\ntheme: {name: wada}',
			[`${RAW}/HEAD/list.md`]: TEXT,
		});

		expect(await load('o/r')).toMatchObject({
			path: 'list.md',
			hasFile: true,
			existing: { theme: 'wada' },
		});
	});

	it('should warn when the site of the repository has another list', async () => {
		serve({
			[`${RAW}/HEAD/awwwesome.yml`]: 'theme: {name: wada}',
			[`${RAW}/HEAD/list.md`]: TEXT,
		});
		const list = await load('o/r/list.md');

		expect(list.existing).toBeUndefined();
		expect(list.hasFile).toBe(true);
		expect(list.notice).toContain('made from README.md');
	});

	it('should warn when the site of the repository has its own theme', async () => {
		serve({
			[`${RAW}/HEAD/README.md`]: TEXT,
			[`${RAW}/HEAD/awwwesome.yml`]: 'title: Mine\ntheme: {file: theme.html}',
		});
		const list = await load('o/r');

		expect(list.notice).toContain('its own theme, theme.html');
		expect(draftToYaml(startDraft(list), list)).toBe(
			'title: Mine\ntheme:\n  name: classic\n',
		);
	});

	it('should keep the file for the head, which is not chosen here', async () => {
		serve({
			[`${RAW}/HEAD/README.md`]: TEXT,
			[`${RAW}/HEAD/awwwesome.yml`]:
				'theme: {name: guide, mode: dark, head: head.html}',
		});
		const list = await load('o/r');
		const draft = startDraft(list);

		expect(draftToYaml(draft, list)).toBe(
			'theme:\n  name: guide\n  mode: dark\n  head: head.html\n',
		);
		// Another theme and the button that clears the settings start from nothing
		expect(draftToYaml(startDraft(list, 'table'), list)).toBe(
			'theme:\n  name: table\n  head: head.html\n',
		);
		expect(draftToYaml({ ...draft, settings: {} }, list)).toBe(
			'theme:\n  name: guide\n  head: head.html\n',
		);
	});

	it('should read a file of another website', async () => {
		const url = 'https://example.com/list.md';
		serve({ [url]: TEXT });
		const list = await load(url);

		expect(list).toMatchObject({ address: url, repository: null, path: url });
		expect(draftToYaml(startDraft(list), list)).toContain(`source: ${url}`);
	});

	const FILE = 'https://example.com/list.md';
	it.each([
		['o/r', {}, 'missing', 'does not exist or is private'],
		['o/r', { [API]: {} }, 'missing', 'has no README'],
		['o/r/docs', { [API]: {} }, 'missing', 'no README in the folder docs'],
		['o/r/a.md', { [API]: {} }, 'missing', 'but the file a.md does not'],
		['o/r', { [`${API}/readme/?ref=HEAD`]: 403 }, 'download', 'limiting'],
		[FILE, {}, 'missing', 'does not exist'],
		[FILE, { [FILE]: 0 }, 'download', 'does not let other websites'],
		[FILE, { [FILE]: 500 }, 'download', 'error 500'],
		[FILE, { [FILE]: ' ' }, 'content', 'empty'],
		[FILE, { [FILE]: '<!DOCTYPE html><p>' }, 'content', 'web page'],
		[FILE, { [FILE]: '<a href="https://a.dev">A</a>' }, 'content', 'in HTML'],
		[FILE, { [FILE]: '# Only text' }, 'content', 'no list of links'],
		[
			'https://example.com/list.rst',
			{ 'https://example.com/list.rst': 'text' },
			'content',
			'a .rst file',
		],
	])(
		'should explain what is wrong with %s (%j)',
		async (input, files, kind, text) => {
			serve(files);

			await expect(load(input)).rejects.toMatchObject({
				kind,
				message: expect.stringContaining(text),
			});
		},
	);
});

describe('add to the repository', () => {
	const yaml = 'title: "A & B #1"\ntheme:\n  name: wada\n';

	it('should open a new file already filled in', () => {
		const url = new URL(addressToAdd('o/r', 'main', yaml, false));

		expect(url.origin + url.pathname).toBe('https://github.com/o/r/new/main');
		expect(url.searchParams.get('filename')).toBe('awwwesome.yml');
		expect(url.searchParams.get('value')).toBe(yaml);
	});

	it('should open the editor of a file that exists', () => {
		expect(addressToAdd('o/r', 'feat/a#1', yaml, true)).toBe(
			'https://github.com/o/r/edit/feat/a%231/awwwesome.yml',
		);
	});
});

describe('workflow', () => {
	it('should be the one of the documentation', () => {
		const guide = readFileSync('docs/publishing.md', 'utf8').replace(
			/^ {3}/gm,
			'',
		);

		expect(guide).toContain(`\`\`\`yaml\n${writeWorkflow()}\`\`\``);
	});

	it('should follow the branch and the file of the list', () => {
		const { on } = parse(
			writeWorkflow({ branch: 'feat/a#1', list: 'my docs/[a].md' }),
		);

		expect(on.push).toEqual({
			branches: ['feat/a#1'],
			paths: ['my docs/\\[a\\].md', 'awwwesome.yml', WORKFLOW_FILE],
		});
		expect(on).not.toHaveProperty('schedule');
	});

	it('should run every day for a list in another place', () => {
		const { on } = parse(writeWorkflow({ list: 'https://a.dev/list.md' }));

		expect(on.schedule).toHaveLength(1);
		expect(on.push.paths).toEqual(['awwwesome.yml', WORKFLOW_FILE]);
	});

	const RAW = 'https://raw.githubusercontent.com/o/r/HEAD';
	it.each([
		['nothing', {}, WORKFLOW_FILE, false],
		['the Action', { [WORKFLOW_FILE]: writeWorkflow() }, WORKFLOW_FILE, true],
		[
			'another workflow',
			{ [WORKFLOW_FILE]: 'name: Other' },
			OTHER_WORKFLOW_FILE,
			false,
		],
	])('should look for it and find %s', async (_, files, file, exists) => {
		serve({
			[`${RAW}/README.md`]: '# A\n- [A](https://a.dev)',
			...Object.fromEntries(
				Object.entries(files).map(([path, text]) => [`${RAW}/${path}`, text]),
			),
		});

		expect((await loadList(readAddress('o/r'))).workflow).toEqual({
			file,
			exists,
		});
	});

	it.each([
		['Owner/List', 'https://owner.github.io/List/'],
		['owner/owner.github.io', 'https://owner.github.io/'],
	])('should know where %s is published', (repository, address) => {
		expect(siteAddress(repository)).toBe(address);
	});
});

const LIST = `# My list

A list

**Legend:** 🔓 open source · 💰 paid (plans)

## Tools
- [A](https://a.dev) - Text 🔓
- [B](https://b.dev) - Text 🔓
- [C](https://c.dev) - Text 💰
- [D](https://d.dev) - Text 💰
## License
- [CC0](https://cc.dev)
`;

describe('suggestions', () => {
	const section = (title: string, depth = 0) => ({ title, links: 5, depth });
	const many = (amount: number, depth = 0) =>
		Array.from({ length: amount }, (_, i) => section(`${depth}-${i}`, depth));
	const suggest = (
		about: string,
		links: number,
		sections = many(4),
		hidden?: string[],
	) =>
		suggestThemes({ title: about, description: '', links, sections }, hidden);
	const first = (...list: Parameters<typeof suggest>) =>
		suggest(...list)[0]?.theme;

	it('should always suggest three different themes that exist', () => {
		const names = themes.map(({ name }) => name);
		for (const links of [1, 40, 120, 900]) {
			for (const about of ['', 'Learning tools about color', 'Blogs']) {
				const found = suggest(about, links).map(({ theme }) => theme);
				expect(new Set(found).size).toBe(3);
				expect(names).toEqual(expect.arrayContaining(found));
			}
		}
	});

	it('should look at what the list is about', () => {
		expect(first('Learn game development', 228, many(9, 1))).toBe('roadmap');
		expect(first('Data Science for Beginners', 37)).toBe('trail');
		expect(first('Awesome List Tools', 60)).toBe('toolbox');
		expect(first('Awesome Colors', 60)).toBe('swatch');
		expect(first('Awesome Newsletters', 373)).toBe('chat');
		expect(first('Awesome Tools', 1339)).toBe('search');
		expect(first('My links', 6)).toBe('profile');
		expect(first('Books for tool makers', 400)).toBe('newspaper');
		expect(first('Awesome Game Engines', 98)).toBe('arcade');
		expect(
			suggestThemes({
				title: 'Design Inspiration',
				description: '',
				links: 169,
				sections: many(9),
				websites: 0.9,
			})[0]?.theme,
		).toBe('moodboard');
		expect(first('Design Inspiration', 169)).toBe('swiss');
		expect(first('Awesome Linux Ricing', 98)).toBe('terminal');
		expect(first('Awesome Postman Alternatives', 53)).toBe('table');
		// Part of a word is not the word
		expect(first('Stools and bookshelves', 200)).toBe('table');
	});

	it('should not mistake one subject for another', () => {
		for (const [about, theme] of [
			['Deep Learning Resources', 'trail'],
			['Community Detection', 'chat'],
			['Indie Hackers', 'terminal'],
			['Computer-Science Opportunities', 'elements'],
			['Software Design', 'swiss'],
		] as const) {
			expect(suggest(about, 90).map((found) => found.theme)).not.toContain(
				theme,
			);
		}
	});

	it('should look at what the links are', () => {
		const facts = { title: 'Things', description: '', links: 200 };
		const sections = many(9);
		const names = (more: { described?: number; papers?: number }) =>
			suggestThemes({ ...facts, sections, ...more }).map(({ theme }) => theme);
		expect(names({ papers: 0.8 })[0]).toBe('table');
		expect(names({ described: 0.9 })[0]).toBe('columns');
		expect(names({ described: 0.1 })).not.toContain('columns');
	});

	it('should say why, with the numbers of the list', () => {
		const found = suggest('Things', 300, many(9));
		const reason = (name: string) =>
			found.find(({ theme }) => theme === name)?.reason;
		expect(reason('table')).toContain('300 links');
		expect(reason('guide')).toContain('9 sections');
	});

	it('should have what each theme says about the lists it suits', () => {
		for (const by of ['need', 'subject', 'shape']) {
			const scores = themes.flatMap(({ suits }) =>
				suits.filter((suit) => suit.by === by).map(({ score }) => score),
			);
			// With two equal ones, the order of the themes would decide
			expect(new Set(scores).size).toBe(scores.length);
			for (const score of scores) {
				expect(Number.isInteger(score) && score >= 1 && score <= 100).toBe(
					true,
				);
			}
		}
	});

	it('should have a theme of each kind for any list', () => {
		const anything = {
			title: '',
			description: '',
			links: 0,
			top: 0,
			nested: 0,
			described: 0,
			papers: 0,
			websites: 0,
		};
		expect(suggestFor(anything)).toHaveLength(3);
		expect(suggestFor({ ...anything, links: 9000, top: 400 })).toHaveLength(3);
	});

	it('should keep the first suggestion of the lists that were judged by hand', () => {
		const missed = CHECKED.filter(
			({ list: _, suits, ...facts }) =>
				!suits.includes(suggestFor(facts)[0]?.theme ?? ''),
		).map(({ list }) => list);

		// Of 200. A new name here is a list that lost a theme that suits it, to
		// a higher score of another theme
		expect(missed).toEqual([
			'ubikron/Awesome-AI-OSINT',
			'iDoka/awesome-automotive-can-id',
			'kiranpalsingh1806/awesome-leetcode',
			'Kikobeats/awesome-network-js',
			'JerryX1110/awesome-segment-anything-extensions',
			'AnirudhG07/awesome-yazi',
			'benedekrozemberczki/awesome-community-detection',
			'zemmsoares/awesome-rices',
			'posquit0/awesome-kong',
		]);
	});

	it('should not count the hidden sections', () => {
		const sections = [...many(6), section('License')];
		const names = (hidden?: string[]) =>
			suggest('Things', 90, sections, hidden).map(({ theme }) => theme);
		expect(names()).toContain('guide');
		expect(names(['License'])[0]).not.toBe('guide');
	});
});

describe('library of themes', () => {
	const suggestions = [
		{ theme: 'table', reason: 'It is long' },
		{ theme: 'arcade', reason: 'It is about games' },
	];
	const names = (...[shelf, search]: [Shelf, string?]) =>
		entriesOf(shelf, suggestions, search).map(({ name }) => name);

	it('should have the suggested themes in order, with the reasons', () => {
		expect(entriesOf('suggested', suggestions)).toEqual([
			{ name: 'table', about: 'It is long' },
			{ name: 'arcade', about: 'It is about games' },
		]);
	});

	it('should find themes by use and by words', () => {
		expect(names('all')).toHaveLength(themes.length);
		expect(names('learn')).toContain('trail');
		expect(names('learn')).not.toContain('table');
		expect(names('all', 'Periodic table')).toEqual(['elements']);
		expect(names('all', 'nothing like this')).toEqual([]);
	});

	it('should say how many themes each part has', () => {
		for (const { shelf, amount } of shelvesFor(suggestions)) {
			expect(amount).toBe(names(shelf).length);
			expect(amount).toBeGreaterThan(0);
		}
	});
});

describe('uses of the themes', () => {
	it('should have at least one for each theme', () => {
		for (const { uses } of themes) expect(uses.length).toBeGreaterThan(0);
	});
});

describe('configuration', () => {
	const load = () => describeList(LIST, 'github:o/r@HEAD:README.md');

	it('should learn from the list what it can', async () => {
		expect(await load()).toMatchObject({
			title: 'My list',
			description: 'A list',
			links: 4,
			markers: { '🔓': 'Open source', '💰': 'Paid' },
			hidden: ['License'],
			sections: [
				{ title: 'Tools', links: 4 },
				{ title: 'License', links: 1 },
			],
		});
	});

	it('should not take an item for a legend', () => {
		expect(readLegend('- [X](https://x.dev) 🔓 💰', ['🔓', '💰']).size).toBe(0);
	});

	it('should write only what differs from the defaults', async () => {
		const list = await load();
		const draft = { ...startDraft(list), markers: [] };

		expect(draftToYaml(draft, list)).toBe('theme:\n  name: classic\n');
		expect(
			draftToYaml(
				{
					...draft,
					title: 'Other',
					theme: 'guide',
					// The green is already the color of the guide, and icon is not its
					settings: { color: '#0F6B4F', mode: 'dark', icon: '🔍' },
				},
				list,
			),
		).toBe('title: Other\ntheme:\n  name: guide\n  mode: dark\n');
	});

	it('should show again a section hidden by default', async () => {
		const list = await load();
		const yaml = draftToYaml({ ...startDraft(list), hide: [] }, list);
		const { links } = await renderSite(LIST, readConfig(yaml), list.source);

		expect(links).toBe(5);
	});

	it('should open the file it wrote', async () => {
		const list = await load();
		const draft = {
			...startDraft(list),
			title: 'Other',
			theme: 'poster',
			settings: { color: '#123456', bands: ['#ff0000', '#00ff00'] },
		};
		const yaml = draftToYaml(draft, list);

		expect(startDraft({ ...list, existing: readDraft(yaml) })).toEqual(draft);
		expect(() => readDraft('theme: { name: neon }')).toThrow('neon');
	});
});

describe('theme chosen before the list', () => {
	it.each([
		[null, 'table', { color: '#123456' }],
		['table', 'table', { color: '#123456' }],
		['wada', 'wada', {}],
	])('should start with %s as %s', async (chosen, theme, settings) => {
		const list = await describeList(LIST, 'github:o/r@HEAD:README.md');
		const existing = { theme: 'table', settings: { color: '#123456' } };

		expect(startDraft({ ...list, existing }, chosen)).toMatchObject({
			theme,
			settings,
		});
		expect(startDraft(list, chosen).theme).toBe(chosen ?? 'classic');
	});
});

describe('showcase', () => {
	it('should have an example of every theme', () => {
		expect(EXAMPLES.map(({ theme }) => theme).sort()).toEqual(
			themes.map(({ name }) => name).sort(),
		);
	});

	it.each(EXAMPLES)('should have the picture of $title', (example) => {
		expect(existsSync(`app/public/showcase/${example.theme}.jpg`)).toBe(true);
		expect(countOf(example)).toBeGreaterThan(0);
	});

	it('should have a demo only for what the preview cannot show', () => {
		expect(demoOf('moodboard')).toBe('./demos/moodboard/#web');
		expect(demoOf('wada')).toBeUndefined();
	});

	it('should show the list with the theme and the texts of the example', async () => {
		const list = await describeList(LIST, 'github:o/r@HEAD:README.md');
		const draft = applyExample(startDraft(list), {
			repository: 'o/r',
			theme: 'wada',
			title: 'Better',
		});

		expect(readDraft(draftToYaml(draft, list))).toMatchObject({
			title: 'Better',
			theme: 'wada',
		});
	});
});
