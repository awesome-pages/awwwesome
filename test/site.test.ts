import { existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import {
	contrast,
	fromOklch,
	hueOf,
	readable,
	textOn,
	toOklab,
} from '../src/color';
import { readConfig } from '../src/config';
import creatures from '../src/dex-creatures.json';
import { renderSite } from '../src/render';
import { describe as describeSite, seoFiles, toAddress } from '../src/seo';
import type { Site } from '../src/site';
import { themes } from '../src/themes';
import { symbolOf } from '../src/themes/elements';
import { letterSize } from '../src/themes/moodboard';

/** The ones for lists. The others are for pages with a few links */
const withTools = themes.filter(({ hasTools }) => hasTools !== false);

const LIST = `# My list

A list of <b>things</b>

## Tools
### Editors
- [Zed](https://zed.dev) - Fast **editor** & more. 🔓
- [Ace](https://ace.dev) - Uses [Node](https://node.dev). 🔓 💰
## Reading
- [Blog](https://blog.dev) - Café stories.
- Only text
`;
const SOURCE = 'github:owner/list@HEAD:README.md';
const MARKERS = 'read:\n  markers: { "🔓": Open source, "💰": Paid }\n';

const OFFER = `# L
## One
- [A](https://a.dev) - Text. 🔓
- [B](https://b.dev) - Text.
## Two
- [C](https://c.dev) - Text. 💰
## Three
- [D](https://d.dev) - Text.
`;

const page = async (yaml = '', list = LIST) => {
	const { html } = await renderSite(list, readConfig(yaml), SOURCE);
	return new JSDOM(html, {
		runScripts: 'dangerously',
		url: 'https://owner.github.io/list/',
		pretendToBeVisual: true,
		beforeParse(window) {
			Object.assign(window, {
				matchMedia: () => ({ matches: true, addEventListener() {} }),
				IntersectionObserver: class {
					observe() {}
				},
			});
		},
	}).window.document;
};

const names = (document: Document) =>
	[...document.querySelectorAll<HTMLElement>('[data-item]')]
		.filter((item) => !item.closest('[hidden]'))
		.map((item) => item.dataset.name);

const search = (document: Document, text: string) => {
	const input = document.querySelector<HTMLInputElement>('[data-search]');
	if (!input) throw new Error('no search');
	input.value = text;
	const { Event } = document.defaultView as unknown as {
		Event: typeof globalThis.Event;
	};
	input.dispatchEvent(new Event('input'));
};

describe.each(themes.map(({ name }) => name))('theme %s', (theme) => {
	const yaml = `${MARKERS}theme:\n  name: ${theme}\n`;

	it('should show every link of the list', async () => {
		const document = await page(yaml);

		expect(document.title).toBe('My list');
		expect(document.querySelector('h1')?.textContent).toBe('My list');
		expect(names(document)).toEqual(['Zed', 'Ace', 'Blog']);
		expect(
			document.querySelector('[data-item] a[href="https://zed.dev"]'),
		).toBeTruthy();
		expect(document.querySelector('[data-item] strong')?.textContent).toBe(
			'editor',
		);
		for (const script of document.querySelectorAll('script')) script.remove();
		expect(document.body.textContent).not.toMatch(/undefined|\[object|&amp;/);
	});

	it.each(['section', 'marker', 'none'])(
		'should group by %s',
		async (groupBy) => {
			const document = await page(`${yaml}  groupBy: ${groupBy}\n`);
			const titles = [
				...document.querySelectorAll(
					'main h2, main section h3, main [data-shelf]',
				),
			].map((title) => title.textContent);

			const has = (text: string) =>
				titles.some((title) => title?.includes(text));
			expect([has('Reading'), has('Others')]).toEqual([
				groupBy === 'section',
				groupBy === 'marker',
			]);
			expect(new Set(names(document))).toEqual(new Set(['Zed', 'Ace', 'Blog']));
		},
	);

	const hasTools = withTools.some(({ name }) => name === theme);
	it.runIf(hasTools)('should search and filter', async () => {
		const document = await page(yaml);

		search(document, 'cafe');
		expect(names(document)).toEqual(['Blog']);
		expect(document.querySelector('[data-count]')?.textContent).toBe(
			'1 of 3 links',
		);

		search(document, 'nothing like this');
		expect(document.querySelector<HTMLElement>('[data-empty]')?.hidden).toBe(
			false,
		);

		document.querySelector<HTMLElement>('[data-clear]')?.click();
		expect(names(document)).toHaveLength(3);

		document.querySelector<HTMLElement>('[data-marker="1"]')?.click();
		expect(names(document)).toEqual(['Ace']);
	});

	it('should apply every common setting', async () => {
		const document = await page(
			`theme: { name: ${theme}, color: "#abc", font: inter, mode: auto, sortBy: name, groupBy: none }`,
		);

		expect(document.documentElement.dataset.mode).toBeUndefined();
		expect(document.head.innerHTML).toContain('--accent:#abc');
		expect(document.head.innerHTML).toContain('scroll-behavior');
		expect(names(document)).toEqual(['Ace', 'Blog', 'Zed']);
	});

	it('should keep the chosen color readable', async () => {
		const { surfaces } = themes.find(({ name }) => name === theme) ?? {};
		for (const color of ['#ffff00', '#000000', '#3b82f6', '#777777']) {
			for (const surface of Object.values(surfaces ?? {})) {
				expect(
					contrast(readable(color, surface), surface),
				).toBeGreaterThanOrEqual(4.5);
			}
			expect(contrast(textOn(color), color)).toBeGreaterThanOrEqual(4.4);
		}
	});
});

describe('search engines', () => {
	const URL_OF_SITE = 'https://owner.github.io/list/';
	const load = async (yaml: string, url?: string, list = LIST) => {
		const { html } = await renderSite(
			list,
			readConfig(yaml),
			SOURCE,
			undefined,
			url,
		);
		// Without running scripts, as many crawlers read it
		return new JSDOM(html).window.document;
	};
	const head = (document: Document) =>
		[...document.head.querySelectorAll('title, meta, link, [type*="ld+json"]')]
			.filter((element) => element.getAttribute('rel') !== 'icon')
			.map((element) => element.outerHTML);

	it('should give the same tags to every theme', async () => {
		const [first, ...others] = await Promise.all(
			themes.map(async ({ name }) =>
				head(await load(`theme: { name: ${name} }`, URL_OF_SITE)),
			),
		);
		for (const other of others) expect(other).toEqual(first);

		const document = await load('', URL_OF_SITE);
		const content = (name: string) =>
			document
				.querySelector(`[name="${name}"], [property="${name}"]`)
				?.getAttribute('content');
		expect(document.documentElement.lang).toBe('en');
		expect(document.title).toBe('My list');
		expect(content('description')).toBe('A list of things');
		expect(content('og:url')).toBe(URL_OF_SITE);
		expect(content('og:image')).toContain('owner/list');
		expect(
			document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
		).toBe(URL_OF_SITE);
		expect(
			JSON.parse(
				document.querySelector('[type="application/ld+json"]')?.textContent ??
					'',
			),
		).toMatchObject({ name: 'My list', mainEntity: { numberOfItems: 3 } });
	});

	const cases = themes.flatMap(({ name }) =>
		['section', 'marker', 'none'].map((groupBy) => [name, groupBy]),
	);
	it.each(cases)(
		'should be readable without scripts in %s, by %s',
		async (name, groupBy) => {
			const document = await load(
				`theme: { name: ${name}, groupBy: ${groupBy} }`,
			);
			const levels = [
				...document.querySelectorAll('h1, h2, h3, h4, h5, h6'),
			].map(({ tagName }) => Number(tagName[1]));

			expect(levels[0]).toBe(1);
			expect(levels.filter((level) => level === 1)).toHaveLength(1);
			for (const [index, level] of levels.entries()) {
				expect(level - (levels[index - 1] ?? 0)).toBeLessThanOrEqual(1);
			}
			expect(document.querySelectorAll('main')).toHaveLength(1);
			for (const [title, url] of [
				['Zed', 'https://zed.dev'],
				['Ace', 'https://ace.dev'],
				['Blog', 'https://blog.dev'],
			]) {
				const link = document.querySelector(`main [data-link][href="${url}"]`);
				expect(link?.textContent).toBe(title);
				expect(link?.getAttribute('rel')).toBe('noopener');
			}
			const ids = [...document.querySelectorAll('[id]')].map(({ id }) => id);
			expect(new Set(ids).size).toBe(ids.length);
		},
	);

	it('should summarize a list without description', async () => {
		const document = await load(
			'',
			undefined,
			'# L\n## A\n- [X](https://x.dev)\n## B\n- [Y](https://y.dev)',
		);

		expect(
			document.querySelector('[name="description"]')?.getAttribute('content'),
		).toBe('L: 2 links in 2 sections, such as A, B');
		expect(document.querySelector('[rel="canonical"]')).toBeNull();
	});

	it('should shorten a long description and complete the address', () => {
		const long = describeSite({
			description: 'word '.repeat(60),
		} as Site);
		expect(long.length).toBeLessThanOrEqual(161);
		expect(long).toMatch(/word…$/);
		expect(toAddress('https://a.dev/list?x#y')).toBe('https://a.dev/list/');
		expect(() => toAddress('javascript:alert(1)')).toThrow('https://');
		expect(seoFiles('https://a.dev/')['sitemap.xml']).toContain(
			'<loc>https://a.dev/</loc>',
		);
	});
});

describe('themes that open one section at a time', () => {
	const open = (document: Document) =>
		[...document.querySelectorAll('[data-active]')].map(({ id }) => id);

	it.each(['columns', 'wada', 'desktop', 'arcade'])(
		'should do it in %s',
		async (name) => {
			const document = await page(`theme: { name: ${name} }`);
			const [first, second] = [
				...document.querySelectorAll<HTMLAnchorElement>('[data-open]'),
			];
			const [tools, reading] = [first, second].map((a) => a?.hash.slice(1));

			expect(open(document)).toEqual([tools]);
			second?.click();
			expect(open(document)).toEqual([reading]);
			expect(second?.getAttribute('aria-current')).toBe('true');
			// A search with results only in another section goes there
			search(document, 'zed');
			expect(open(document)).toEqual([tools]);
		},
	);
});

it('should move the cursor of the arcade with the keyboard', async () => {
	const document = await page('theme: { name: arcade }');
	const { KeyboardEvent } = document.defaultView as unknown as {
		KeyboardEvent: typeof globalThis.KeyboardEvent;
	};
	const selected = () =>
		document.querySelector<HTMLElement>('[data-selected]')?.dataset.name;

	expect(selected()).toBe('Zed');
	document.body.dispatchEvent(
		new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
	);
	expect(selected()).toBe('Ace');
	expect(document.activeElement?.textContent).toBe('Ace');
	document.querySelectorAll<HTMLElement>('[data-open]')[1]?.click();
	expect(selected()).toBe('Blog');
});

it.each([
	['Broken Link Checker', 'Bl'],
	['lychee', 'Ly'],
	['AnswerLens', 'Al'],
	['awesome-lint', 'Al'],
	['Élan', 'Él'],
	['C', 'C'],
	['🚀', '?'],
])('should make an element of %s', (name, symbol) => {
	expect(symbolOf(name)).toBe(symbol);
});

it('should bring the font of the titles besides the chosen one', async () => {
	const { fonts, html } = await renderSite(
		LIST,
		readConfig('theme: { name: arcade, font: inter }'),
		SOURCE,
	);
	const paths = fonts.map(({ path }) => path).join();
	expect(paths).toMatch(/inter.*press-start-2p/);
	expect(html).toContain("--display:'Press Start 2P'");
});

it('should sort by the columns of the table', async () => {
	const document = await page('theme: { name: table }');
	const [name] = document.querySelectorAll<HTMLElement>('[data-sort-column]');

	name?.click();
	expect(names(document)).toEqual(['Ace', 'Blog', 'Zed']);
	name?.click();
	expect(names(document)).toEqual(['Zed', 'Blog', 'Ace']);
	expect(name?.closest('th')?.getAttribute('aria-sort')).toBe('descending');
});

/** Opens the dialog, chooses and returns what would be downloaded. */
const exportFrom = async (document: Document, folders = true) => {
	const window = document.defaultView as unknown as Window & typeof globalThis;
	const dialog = document.querySelector('[data-exporter]') as HTMLDialogElement;
	const files: Blob[] = [];
	window.URL.createObjectURL = (file) => {
		files.push(file as Blob);
		return '#';
	};
	window.URL.revokeObjectURL = () => {};
	dialog.showModal ??= () => {};
	document.querySelector<HTMLElement>('[data-export]')?.click();
	const scope = dialog.querySelector('[data-export-scope]') as HTMLElement;
	const box = dialog.querySelector('[name="folders"]') as HTMLInputElement;
	box.checked = folders;
	const isFiltered = !scope.hidden;
	dialog.querySelector('form')?.dispatchEvent(
		Object.assign(new window.Event('submit', { cancelable: true }), {
			submitter: dialog.querySelector('[value="download"]'),
		}),
	);
	const reader = new window.FileReader();
	const text = await new Promise<string>((resolve) => {
		reader.onload = () => resolve(String(reader.result));
		reader.readAsText(files[0] as Blob);
	});
	return { text, isFiltered };
};

const outline = (text: string) =>
	text
		.split('\n')
		.filter((line) => line.includes('<DT>'))
		.map((line) => line.replace(/<[^>]+>/g, ''));

describe('export to bookmarks', () => {
	it.each(withTools.map(({ name }) => name))(
		'should export every link once from the theme %s',
		async (theme) => {
			for (const groupBy of ['section', 'marker', 'none']) {
				const { text, isFiltered } = await exportFrom(
					await page(
						`${MARKERS}theme: { name: ${theme}, groupBy: ${groupBy} }`,
					),
				);
				expect(isFiltered).toBe(false);
				expect(outline(text)).toEqual([
					'    My list',
					'        Tools',
					'            Editors',
					'                Zed',
					'                Ace',
					'        Reading',
					'            Blog',
				]);
				expect(text).toContain('<DT><A HREF="https://ace.dev">Ace</A>');
				expect(text.match(/<DL>/g)).toHaveLength(5);
				expect(text.match(/<\/DL>/g)).toHaveLength(5);
			}
		},
	);

	it('should export only the filtered links, without folders', async () => {
		const document = await page();
		search(document, 'cafe');
		const { text, isFiltered } = await exportFrom(document, false);

		expect(isFiltered).toBe(true);
		expect(outline(text)).toEqual(['    My list', '        Blog']);
	});

	it('should escape titles and addresses', async () => {
		const { text } = await exportFrom(
			await page(
				'',
				'# L\n## </script><b>A & B\n- [C &lt; "D"](https://d.dev/?a=1&b=2)',
			),
		);

		expect(text).toContain(
			'<DT><A HREF="https://d.dev/?a=1&amp;b=2">C &lt; &quot;D&quot;</A>',
		);
		expect(text).toContain('<DT><H3>A &amp; B</H3>');
	});
});

it('should sort by name on request in the classic theme', async () => {
	const document = await page();
	const select = document.querySelector<HTMLSelectElement>('[data-sort]');
	if (!select) throw new Error('no sort');
	select.value = 'name';
	const { Event } = document.defaultView as unknown as {
		Event: typeof globalThis.Event;
	};
	select.dispatchEvent(new Event('change'));

	expect(names(document)).toEqual(['Ace', 'Blog', 'Zed']);
});

describe('the profile theme', () => {
	const NETWORKS = `- [Code](https://github.com/someone)
- [Work](https://br.linkedin.com/in/someone/)`;
	const profile = (list: string, settings = '') =>
		page(`theme: { name: profile, ${settings} }`, `# Élan\n## S\n${list}`);
	const icons = (document: Document) =>
		document.querySelectorAll('.icons svg').length;

	it('should have nothing of a list', async () => {
		const document = await profile(NETWORKS);
		expect(
			document.querySelector(
				'dialog, [data-search], [data-export], [data-count], [data-marker]',
			),
		).toBeNull();
	});

	it('should show as icons the profiles of someone', async () => {
		const document = await profile(NETWORKS);
		expect(icons(document)).toBe(2);
		expect(document.querySelector('.icons a')?.textContent).toBe('Code');
	});

	it.each([
		['a page that is not a profile', '[P](https://github.com/someone/project)'],
		['a site that is not known', '[P](https://a.dev)'],
		['a similar address', '[P](https://notlinkedin.com/in/someone)'],
		['a description', '[P](https://x.com/someone) - Says something.'],
		['a repeated network', '[P](https://github.com/another)'],
	])('should keep the buttons with %s', async (_, link) => {
		const document = await profile(`${NETWORKS}\n- ${link}`);
		expect(icons(document)).toBe(0);
		expect(document.querySelectorAll('.button')).toHaveLength(3);
	});

	it('should show the photo or, without one, the initial', async () => {
		const avatar = async (settings?: string) =>
			(await profile(NETWORKS, settings)).querySelector('.avatar');

		expect((await avatar())?.textContent).toBe('É');
		expect(
			(await avatar('avatar: "https://a.dev/me.png"'))?.getAttribute('src'),
		).toBe('https://a.dev/me.png');
	});
});

describe('the toolbox theme', () => {
	const toolbox = (extras = '') =>
		`theme:\n  name: toolbox\n${extras.replace(/^/gm, '  ')}`;
	const iconsOf = (document: Document, selector = '.tile use') =>
		[...document.querySelectorAll(selector)].map((use) =>
			use.getAttribute('href'),
		);

	it('should suggest an icon for each section and draw it once', async () => {
		const document = await page(toolbox());

		// "Editors" is inside "Tools"
		expect(iconsOf(document)).toEqual([
			'#icon-file-text',
			'#icon-file-text',
			'#icon-book-open',
		]);
		expect(iconsOf(document, '.sections use')).toEqual([
			'#icon-wrench',
			'#icon-book-open',
		]);
		const drawings = [...document.querySelectorAll('symbol')];
		expect(drawings.map(({ id }) => id).sort()).toEqual([
			'icon-book-open',
			'icon-file-text',
			'icon-wrench',
		]);
		expect(drawings.every(({ children }) => children.length > 0)).toBe(true);
	});

	it('should follow the icons that the owner chose', async () => {
		const document = await page(
			toolbox('icons: { "✏️ editors": pencil, Reading: none }'),
		);

		expect(iconsOf(document)).toEqual(['#icon-pencil', '#icon-pencil']);
		expect(iconsOf(document, '.sections use')).toEqual(['#icon-wrench']);
		expect(
			document.querySelector<HTMLElement>('[data-name=Blog] .tile')?.dataset
				.initials,
		).toBe('Bl');
	});

	it('should explain that an icon does not exist', async () => {
		await expect(page(toolbox('icons: { Tools: wrenhc }'))).rejects.toThrow(
			'theme.icons.Tools: "wrenhc" is not an icon',
		);
	});

	it('should show the note in the place of the description', async () => {
		const textOf = async (extras?: string) =>
			(await page(toolbox(extras))).querySelector('.finder p')?.textContent;

		expect(await textOf('note: No signup')).toBe('No signup');
		expect(await textOf()).toBe('A list of things');
	});

	it('should show the initials when there are no favicons', async () => {
		const document = await page(toolbox('tile: favicon'));

		expect(document.querySelectorAll('.tile[data-initials]')).toHaveLength(3);
		expect(document.querySelector('main img')).toBeNull();
	});

	it('should give the same color to a section and to its cards', async () => {
		const list = `# L\n## About\nText.\n${LIST.slice(LIST.indexOf('## Tools'))}`;
		const document = await page(toolbox(), list);
		const style = (selector: string) =>
			document.querySelector(selector)?.getAttribute('style');

		expect(style('.sections [value=reading]')).toMatch(/--hue/);
		expect(style('[data-name=Blog]')).toBe(style('.sections [value=reading]'));
	});

	it('should keep the favorites in the browser', async () => {
		const document = await page(toolbox());
		const row = document.querySelector<HTMLElement>('[data-favorites]');
		const star = document.querySelector<HTMLElement>(
			'[data-name=Ace] [data-favorite]',
		);
		const storage = document.defaultView?.localStorage;
		const key = 'awwwesome:favorites:/list/';
		expect(row?.hidden).toBe(true);

		star?.click();
		expect(star?.getAttribute('aria-pressed')).toBe('true');
		expect(row?.hidden).toBe(false);
		expect(row?.querySelector('a')?.href).toBe('https://ace.dev/');
		expect(storage?.getItem(key)).toBe('["https://ace.dev"]');

		star?.click();
		expect(row?.hidden).toBe(true);
		expect(storage?.getItem(key)).toBe('[]');
	});
});

it.each(['swatch', 'toolbox'])(
	'should only offer the markers of the chosen section in %s',
	async (name) => {
		const document = await page(`${MARKERS}theme: { name: ${name} }`, OFFER);
		const press = (selector: string) =>
			document.querySelector<HTMLElement>(selector)?.click();
		const offered = () =>
			[...document.querySelectorAll<HTMLElement>('[data-marker]')]
				.filter((button) => !button.closest('[hidden]'))
				.map(({ textContent }) => textContent);
		expect(offered()).toEqual(['🔓 Open source', '💰 Paid']);

		press('[data-marker="1"]');
		press('[data-section-filter][value=one]');
		expect(offered()).toEqual(['🔓 Open source']);
		// "Paid" was chosen, and there is none here
		expect(names(document)).toEqual(['A', 'B']);

		press('[data-section-filter][value=three]');
		expect(offered()).toEqual([]);
		expect(names(document)).toEqual(['D']);

		press('[data-section-filter][value=""]');
		expect(offered()).toEqual(['🔓 Open source', '💰 Paid']);
		expect(names(document)).toEqual(['A', 'B', 'C', 'D']);
	},
);

it('should convert colors from and to OKLCH', () => {
	const [l, a, b] = toOklab('#15803d');
	expect(l).toBeCloseTo(0.5273, 3);
	expect(Math.hypot(a, b)).toBeCloseTo(0.1371, 3);
	expect(hueOf('#15803d')).toBeCloseTo(150.07, 1);
	expect(fromOklch([0.5273, 0.1371, 150.07])).toBe('#15803d');
	// More vivid than any screen in sRGB: only the chroma changes
	const vivid = fromOklch([0.7, 0.4, 150]);
	expect(toOklab(vivid)[0]).toBeCloseTo(0.7, 1);
	expect(Math.abs(hueOf(vivid) - 150)).toBeLessThan(2);
});

describe('the roadmap theme', () => {
	const ROADMAP = 'theme: { name: roadmap }';
	const many = (name: string, amount: number) =>
		Array.from(
			{ length: amount },
			(_, i) => `- [${name}${i + 1}](https://${name}${i + 1}.dev) - About it.`,
		).join('\n');
	const FIELD = `# My field\n## Art\n- [Own](https://own.dev)\n### Shapes\n${many('s', 8)}\n### Colors\n${many('c', 2)}\n## Sound\n${many('n', 5)}`;
	const find = (document: Document, selector: string) =>
		document.querySelector<HTMLElement>(selector);
	const open = async (yaml = ROADMAP, list = FIELD) => {
		const document = await page(yaml, list);
		Object.assign(document.defaultView?.Element.prototype ?? {}, {
			scrollIntoView() {},
		});
		return document;
	};

	it('should keep the order of the list across both sides', async () => {
		const document = await open();

		expect(names(document)).toEqual([
			'Own',
			...['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'],
			...['c1', 'c2', 'n1', 'n2', 'n3', 'n4', 'n5'],
		]);
		const sides = [...document.querySelectorAll('.side')].map(
			(side) => side.querySelectorAll('[data-item]').length,
		);
		// Without subsections, the links of the section are divided
		expect(sides).toEqual([9, 2, 3, 2]);
	});

	it('should show the details of a link, and mark it from there', async () => {
		const document = await open();
		const panel = find(document, '[data-panel]');
		expect(panel?.hidden).toBe(true);

		find(document, '[data-name="s1"] [data-link]')?.click();
		expect(panel?.hidden).toBe(false);
		expect(find(document, '[data-panel-path]')?.textContent).toBe(
			'Art / Shapes',
		);
		expect(find(document, '[data-panel-text]')?.textContent).toBe('About it.');
		expect(find(document, '[data-panel-link]')?.getAttribute('href')).toBe(
			'https://s1.dev',
		);

		find(document, '[data-set="done"]')?.click();
		expect(find(document, '[data-done-total]')?.textContent).toBe('1');
		find(document, '[data-set="skipped"]')?.click();
		expect(find(document, '[data-done-total]')?.textContent).toBe('0');
		expect(find(document, '[data-name="s1"]')?.dataset.progress).toBe(
			'skipped',
		);

		find(document, '[data-panel-close]')?.click();
		expect(panel?.hidden).toBe(true);
		expect(document.activeElement?.textContent).toBe('s1');
	});

	it('should open what a search finds, even in a closed section', async () => {
		const document = await open();
		const node = find(document, '[data-node]');
		node?.click();
		expect(node?.getAttribute('aria-expanded')).toBe('false');
		const diagram = find(document, '[data-diagram]');
		expect(diagram?.hasAttribute('data-filtering')).toBe(false);

		search(document, 's8');
		expect(names(document)).toEqual(['s8']);
		expect(diagram?.hasAttribute('data-filtering')).toBe(true);
	});

	it('should show the other links of a long box', async () => {
		const document = await open();
		const buttons = document.querySelectorAll<HTMLElement>('[data-more]');
		expect(buttons).toHaveLength(1);
		expect(buttons[0]?.textContent).toBe('+ 3 more');

		buttons[0]?.click();
		expect(buttons[0]?.textContent).toBe('Show fewer');
	});

	it('should draw a list without sections', async () => {
		const document = await open(
			'theme: { name: roadmap, groupBy: none }',
			FIELD,
		);
		expect(names(document)).toHaveLength(16);
		expect(find(document, '[data-fold]')).toBeNull();
	});
});

describe('the chat theme', () => {
	const TALKS =
		'# My list\n## Getting started\n- [A](https://a.dev) - Text of A.\n## Audio\n- [B](https://b.dev)\n### Players\n- [C](https://c.dev)\n- [D](https://d.dev)';
	const KEY = 'awwwesome:known:/list/';
	const open = async (known?: string[], extras = '') => {
		const { html } = await renderSite(
			TALKS,
			readConfig(`theme: { name: chat${extras} }`),
			SOURCE,
		);
		return new JSDOM(html, {
			runScripts: 'dangerously',
			url: 'https://owner.github.io/list/',
			pretendToBeVisual: true,
			beforeParse(window) {
				Object.assign(window, {
					CSS: { escape: (text: string) => text },
					matchMedia: () => ({ matches: true, addEventListener() {} }),
				});
				if (known) window.localStorage.setItem(KEY, JSON.stringify(known));
			},
		}).window.document;
	};
	const texts = (document: Document, selector: string) =>
		[...document.querySelectorAll<HTMLElement>(selector)]
			.filter((element) => !element.closest('[hidden]'))
			.map(({ textContent }) => textContent);
	const saved = (document: Document) =>
		JSON.parse(document.defaultView?.localStorage.getItem(KEY) ?? '[]');

	it('should have no news in the first visit', async () => {
		const document = await open();
		expect(texts(document, '[data-unread]')).toEqual([]);
		expect(texts(document, '[data-view]')).toEqual([]);
		expect(names(document)).toEqual(['A', 'B', 'C', 'D']);
		expect(saved(document)).toHaveLength(4);
	});

	it('should put the news first, at the end of their conversation', async () => {
		const document = await open([
			'https://a.dev',
			'https://d.dev',
			'https://gone.dev',
		]);
		expect(texts(document, '.entry b')).toEqual(['Audio', 'Getting started']);
		expect(names(document)).toEqual(['D', 'B', 'C', 'A']);
		expect(texts(document, '.line')).toEqual(['2 new since your last visit']);
		// It left its subsection, and says which one it was
		expect(texts(document, '.part')).toEqual(['Players']);
		// The conversation is open, so its news were read
		expect(texts(document, '[data-unread]')).toEqual([]);
		expect(saved(document)).toHaveLength(4);
	});

	it('should keep as unread what was not opened', async () => {
		const document = await open(['https://b.dev', 'https://c.dev']);
		expect(texts(document, '[data-unread]')).toEqual(['1']);
		expect(texts(document, '[data-next]')[0]).toContain('Audio');
		expect(saved(document)).not.toContain('https://d.dev');

		document.querySelector<HTMLElement>('[data-view="new"]')?.click();
		expect(names(document)).toEqual(['A', 'D']);
	});

	it('should have sets of colors', async () => {
		const chat = async (extras?: string) =>
			(await open(undefined, extras)).querySelector<HTMLElement>('.chat')
				?.dataset;
		expect(await chat()).toMatchObject({ colors: 'plum', pattern: 'doodles' });
		expect(await chat(', pattern: none')).toMatchObject({ pattern: 'none' });
		expect(await chat(', colors: green')).not.toHaveProperty('ownColor');
		expect(await chat(', colors: green, color: "#123456"')).toMatchObject({
			colors: 'green',
			ownColor: '',
		});
	});
});

describe('the search theme', () => {
	const MANY = Array.from(
		{ length: 30 },
		(_, i) => `- [Game ${i + 1}](https://games.dev/${i + 1}) - Fun.`,
	).join('\n');
	const SOFTWARE = `# My list\n## Software\n### Photos\n- [Gallery](https://a.dev) - Shows any photo. ([Demo](https://a.dev/demo), [Source Code](https://a.dev/code))\n- [Photo Prism](https://b.dev) - Sorts pictures.\n### Games\n${MANY}\n## Others\n- [Notes](https://c.dev) - Text and a photo.`;
	const open = async (hash = '') => {
		const { html } = await renderSite(
			SOFTWARE,
			readConfig('theme: { name: search }'),
			SOURCE,
		);
		const { window } = new JSDOM(html, {
			runScripts: 'dangerously',
			url: `https://owner.github.io/list/${hash}`,
			pretendToBeVisual: true,
			beforeParse(window) {
				Object.assign(window, {
					scrollTo() {},
					matchMedia: () => ({ matches: true, addEventListener() {} }),
				});
			},
		});
		const { document } = window;
		return {
			window,
			document,
			shown: () =>
				[...document.querySelectorAll('[data-shown] .title')].map(
					({ textContent }) => textContent,
				),
			tabs: () =>
				[...document.querySelectorAll('[data-tabs] button')].map(
					({ textContent }) => textContent,
				),
			view: () =>
				document.querySelector<HTMLElement>('[data-finder]')?.dataset.page,
			click: (selector: string) =>
				document.querySelector<HTMLElement>(selector)?.click(),
			type: (text: string) => {
				const field = document.querySelector<HTMLInputElement>('[data-search]');
				if (!field) throw new Error('There is no search');
				field.value = text;
				field.dispatchEvent(new window.Event('input'));
			},
		};
	};

	it('should start by asking, with the sections that divide the list', async () => {
		const { document, view } = await open();
		expect(view()).toBe('home');
		const shelves = [...document.querySelectorAll('.home [data-shelf]')];
		expect(shelves.map(({ textContent }) => textContent)).toEqual([
			'Photos',
			'Games',
			'Others',
		]);
	});

	it('should put first what has the word in its name', async () => {
		const { document, window, shown, tabs, type, view } = await open();
		type('photo');
		expect(view()).toBe('results');
		expect(shown()).toEqual(['Photo Prism', 'Gallery', 'Notes']);
		expect(tabs()).toEqual(['All 3', 'Photos 2', 'Others 1']);
		expect(document.querySelector('.hit')?.textContent).toBe('photo');
		expect(window.location.hash).toBe('#q=photo');

		type('');
		expect(document.querySelector('.hit')).toBeNull();
	});

	it('should keep the counts of the other sections in one of them', async () => {
		const { shown, tabs, type, click } = await open();
		type('photo');
		click('[data-tabs] button:last-of-type');
		expect(shown()).toEqual(['Notes']);
		expect(tabs()).toEqual(['All 3', 'Photos 2', 'Others 1']);
		// The section that was open has none of these
		type('prism');
		expect(shown()).toEqual(['Photo Prism']);
	});

	it('should show the page that the address says', async () => {
		const { document, shown } = await open('#in=games&page=2');
		expect(shown()).toHaveLength(10);
		expect(shown()[0]).toBe('Game 21');
		expect(document.querySelector('[data-status]')?.textContent).toBe(
			'30 links in Games, page 2 of 2',
		);
	});

	it('should not show the first page before the results', async () => {
		const { html } = await renderSite(
			SOFTWARE,
			readConfig('theme: { name: search }'),
			SOURCE,
		);
		// As when only the start of the page has arrived
		const start = html.slice(0, html.indexOf('<main>'));
		const { document } = new JSDOM(start, {
			runScripts: 'dangerously',
			url: 'https://owner.github.io/list/#q=photo',
		}).window;
		expect(
			document.querySelector<HTMLElement>('[data-finder]')?.dataset.page,
		).toBe('results');
		expect(
			document.querySelector<HTMLInputElement>('[data-search]')?.value,
		).toBe('photo');
	});

	it('should open a section, and go back to the start', async () => {
		const { window, shown, click, view } = await open();
		click('[data-shelf="Photos"]');
		expect(shown()).toEqual(['Gallery', 'Photo Prism']);
		expect(window.location.hash).toBe('#in=photos');
		click('[data-home]');
		expect(view()).toBe('home');
		expect(window.location.hash).toBe('');
	});

	it('should give a line to the links at the end of a description', async () => {
		const { document } = await open();
		const gallery = document.querySelector('[data-name="Gallery"]');
		expect(gallery?.querySelector('.text')?.textContent).toBe(
			'Shows any photo.',
		);
		const more = [...(gallery?.querySelectorAll('.more a') ?? [])];
		expect(more.map(({ textContent }) => textContent)).toEqual([
			'Demo',
			'Source Code',
		]);
	});
});

describe('the moodboard theme', () => {
	const WALL =
		'# My list\n## Sites\n- [One](https://a.dev) - First.\n- [Two](https://b.dev) - Second.\n## Games\n- [Three](https://c.dev) - Third.\n- [Four](https://d.dev) - Fourth.\n- [Five](https://e.dev) - Fifth.\n';
	const open = async (extra = '', markdown = WALL) => {
		const asked: string[] = [];
		const { html } = await renderSite(
			markdown,
			readConfig(`theme: { name: moodboard${extra} }`),
			SOURCE,
			undefined,
			undefined,
			undefined,
			undefined,
			{
				async findPreviews(groups) {
					asked.push(...groups.flat());
					const image = { path: 'images/b.jpg', width: 1200, height: 630 };
					return new Map([['https://b.dev', image]]);
				},
				async findFavicons(items) {
					return new Map(items.map(({ url }) => [url, 'icons/x.png']));
				},
			},
		);
		const { window } = new JSDOM(html, {
			runScripts: 'dangerously',
			url: 'https://owner.github.io/list/',
			beforeParse(window) {
				Object.assign(window, {
					matchMedia: () => ({ matches: true, addEventListener() {} }),
				});
				const { prototype } = window.HTMLDialogElement;
				prototype.showModal = function () {
					this.open = true;
				};
				prototype.close = function () {
					this.open = false;
				};
			},
		});
		const { document } = window;
		const text = (selector: string) =>
			document.querySelector(selector)?.textContent;
		return {
			asked,
			document,
			viewer: () => [text('[data-viewer-name]'), text('[data-viewer-place]')],
			click: (selector: string) =>
				document.querySelector<HTMLElement>(selector)?.click(),
			press: (key: string) =>
				document
					.querySelector('[data-viewer]')
					?.dispatchEvent(
						new window.KeyboardEvent('keydown', { key, bubbles: true }),
					),
			search: (words: string) => search(document, words),
		};
	};

	it('should show the image of a link, or a poster with its name', async () => {
		const { document } = await open();
		const pictures = [...document.querySelectorAll('.cards .picture > *')];
		expect(pictures.map(({ className }) => className || 'image')).toEqual([
			'poster',
			'image',
			'poster',
			'poster',
			'poster',
		]);
		expect(pictures[0]?.textContent).toBe('One');
	});

	it('should only ask for the images that the owner wants', async () => {
		const { asked } = await open(
			', images: 3, withoutImage: ["https://a.dev"]',
		);
		expect(asked).toEqual(['https://b.dev', 'https://c.dev']);
		expect((await open(', images: 0')).asked).toEqual([]);
	});

	it('should go from one picture to the next, also to another section', async () => {
		const { click, press, viewer, document } = await open();
		click('[data-name="Two"] [data-view]');
		expect(viewer()).toEqual(['Two', '2 of 2']);
		expect(document.querySelectorAll('[data-strip] li')).toHaveLength(2);
		press('ArrowRight');
		expect(viewer()).toEqual(['Three', '1 of 3']);
		expect(document.querySelectorAll('[data-strip] li')).toHaveLength(3);
		press('ArrowLeft');
		press('ArrowLeft');
		press('ArrowLeft');
		expect(viewer()).toEqual(['One', '1 of 2']);
	});

	it('should only go through what the search found', async () => {
		const { click, press, viewer, search } = await open();
		search('f');
		click('[data-name="One"] [data-view]');
		expect(viewer()).toEqual(['One', '1 of 1']);
		press('ArrowRight');
		expect(viewer()).toEqual(['Four', '1 of 2']);
	});

	it('should have letters that fit the longest word', () => {
		expect(letterSize('Short')).toBeGreaterThan(
			letterSize('Internationalization'),
		);
		expect(letterSize('A name with many words, and still going')).toBeLessThan(
			letterSize('A name'),
		);
	});
});

describe('the trail theme', () => {
	const TRAIL = 'theme: { name: trail }';
	const STAGES =
		'# My list\n## One\n- [A](https://a.dev) - Text of A.\n- [B](https://b.dev)\n## Two\n- [C](https://c.dev)\n- [A again](https://a.dev)';
	const textOf = (document: Document, selector: string) =>
		document.querySelector(selector)?.textContent;
	const click = (document: Document, selector: string) =>
		document.querySelector<HTMLElement>(selector)?.click();

	it('should start at the first stop', async () => {
		const document = await page(TRAIL, STAGES);

		expect(textOf(document, '[data-next-label]')).toBe('First stop');
		expect(textOf(document, '[data-next-title]')).toBe('A');
		expect(textOf(document, '[data-next-description]')).toBe('Text of A.');
		expect(
			document.querySelector('[data-next-link]')?.getAttribute('href'),
		).toBe('https://a.dev');
	});

	it('should mark a stop as done only when the visitor says so', async () => {
		const document = await page(TRAIL, STAGES);
		click(document, '[data-link]');
		expect(textOf(document, '[data-done-total]')).toBe('0');

		click(document, '[data-done-toggle]');
		// The same address is in two stops
		expect(textOf(document, '[data-done-total]')).toBe('2');
		expect(textOf(document, '[data-next-title]')).toBe('B');
		expect(
			document.defaultView?.localStorage.getItem('awwwesome:done:/list/'),
		).toBe('["https://a.dev"]');

		click(document, '[data-done-toggle]');
		expect(textOf(document, '[data-done-total]')).toBe('0');
	});

	it('should reach the summit, and ask before starting over', async () => {
		const document = await page(TRAIL, STAGES);
		for (let stop = 0; stop < 3; stop++) click(document, '[data-next-done]');

		const next = document.querySelector<HTMLElement>('[data-next]');
		expect(next?.hidden).toBe(true);
		expect(textOf(document, '[data-summit-title]')).toBe(
			'You reached the summit',
		);
		click(document, '[data-restart]');
		expect(textOf(document, '[data-done-total]')).toBe('4');
		click(document, '[data-restart]');
		expect(textOf(document, '[data-done-total]')).toBe('0');
		expect(next?.hidden).toBe(false);
	});

	it('should skip a stop without counting it as done', async () => {
		const document = await page(TRAIL, STAGES);
		click(document, '[data-next-skip]');

		expect(textOf(document, '[data-next-title]')).toBe('B');
		expect(textOf(document, '[data-done-total]')).toBe('0');
		expect(document.querySelectorAll('[data-item][data-skipped]')).toHaveLength(
			2,
		);

		// Marking it later is enough: it is not skipped anymore
		click(document, '[data-done-toggle]');
		expect(document.querySelector('[data-item][data-skipped]')).toBeNull();
		expect(textOf(document, '[data-done-total]')).toBe('2');
	});

	it('should skip any stop, and find it again later', async () => {
		const document = await page(TRAIL, STAGES);
		const [, second] =
			document.querySelectorAll<HTMLElement>('[data-skip-toggle]');
		const shown = () =>
			[
				...document.querySelectorAll<HTMLElement>('[data-item]:not([hidden])'),
			].map(({ dataset }) => dataset.name);
		Object.assign(document.defaultView?.Element.prototype ?? {}, {
			scrollIntoView() {},
		});

		second?.click();
		// The next stop is another one, and it stays
		expect(textOf(document, '[data-next-title]')).toBe('A');
		click(document, '[data-show-skipped]');
		expect(shown()).toEqual(['B']);

		second?.click();
		expect(document.querySelector('[data-item][data-skipped]')).toBeNull();
		expect(shown()).toEqual(['B']);
		click(document, '[data-state="todo"]');
		expect(shown()).toEqual(['A', 'B', 'C', 'A again']);
	});

	it('should undo a skip made from the next stop', async () => {
		const document = await page(TRAIL, STAGES);
		click(document, '[data-next-skip]');
		expect(textOf(document, '[data-undo]')).toBe('Skipped “A”. Undo');

		click(document, '[data-undo] button');
		expect(textOf(document, '[data-next-title]')).toBe('A');
		expect(textOf(document, '[data-undo]')).toBe('');
	});

	it('should offer the skipped stops again at the summit', async () => {
		const document = await page(TRAIL, STAGES);
		// Not in the browser of the tests
		Object.assign(document.defaultView?.Element.prototype ?? {}, {
			scrollIntoView() {},
		});
		const back = document.querySelector<HTMLElement>('[data-unskip]');
		click(document, '[data-next-skip]');
		expect(back?.hidden).toBe(true);
		click(document, '[data-next-done]');
		click(document, '[data-next-done]');

		expect(textOf(document, '[data-summit-text]')).toBe(
			'2 stops skipped on the way',
		);
		expect(back?.hidden).toBe(false);
		back?.click();
		expect(textOf(document, '[data-next-title]')).toBe('A');
		expect(document.activeElement?.textContent).toBe('A');
	});

	it('should have no signs when there is a single stage', async () => {
		const document = await page(TRAIL, '# My list\n- [A](https://a.dev)');

		expect(document.querySelector('.sign')).toBeNull();
		expect(textOf(document, '[data-next-title]')).toBe('A');
	});
});

describe('the dex theme', () => {
	const DEX = 'theme: { name: dex }';
	const list = (names: string[]) =>
		`# My list\n## One\n${names.map((name) => `- [${name}](https://${name.toLowerCase().replaceAll(' ', '-')}.dev) - Text.\n`).join('')}`;
	const homes = (html: string) =>
		new Map(
			[
				...new JSDOM(html).window.document.querySelectorAll<HTMLElement>(
					'[data-creature]',
				),
			].map(({ dataset }) => [dataset.name, dataset.creature]),
		);
	const render = (names: string[], previous = '') =>
		renderSite(
			list(names),
			readConfig(DEX),
			SOURCE,
			undefined,
			undefined,
			undefined,
			undefined,
			{ previousPage: async () => previous },
		);
	const familyOf = (slug = '') =>
		creatures.find((creature) => creature.slug === slug)?.family;

	it('should give another creature to each link, and repeat only after all', async () => {
		const names = (length: number) =>
			Array.from({ length }, (_, index) => `L${index}`);
		const few = homes((await render(names(creatures.length))).html);
		expect(new Set(few.values()).size).toBe(creatures.length);

		const many = homes((await render(names(creatures.length + 5))).html);
		expect(many.size).toBe(creatures.length + 5);
		expect([...many.values()]).not.toContain(undefined);
	});

	it('should give a family to the links about the same subject', async () => {
		const found = homes((await render(['Zed', 'Crawl one', 'Crawl two'])).html);
		const families = [...found.values()].map(familyOf);

		expect(families[1]).toBe(families[2]);
		expect(families[0]).not.toBe(families[1]);
	});

	it('should keep the creature of each link when the list changes', async () => {
		const before = await render(['B', 'C', 'D', 'E']);
		const after = homes((await render(['A', 'B', 'D', 'E'], before.html)).html);

		for (const name of ['B', 'D', 'E']) {
			expect(after.get(name)).toBe(homes(before.html).get(name));
		}
		expect(new Set(after.values()).size).toBe(4);
	});

	describe('with an address twice in the list', () => {
		const TWICE =
			'# My list\n## One\n- [A](https://a.dev) - Text.\n## Two\n- [Also A](https://a.dev) - Text.\n- [B](https://b.dev) - Text.';

		it('should keep the creature of both links', async () => {
			const build = (previous: string) =>
				renderSite(
					TWICE,
					readConfig(DEX),
					SOURCE,
					undefined,
					undefined,
					undefined,
					undefined,
					{ previousPage: async () => previous },
				);
			const before = await build('');

			expect(homes((await build(before.html)).html)).toEqual(
				homes(before.html),
			);
		});

		it('should count both as found', async () => {
			const document = await page(DEX, TWICE);
			document.querySelector<HTMLElement>('[data-link]')?.click();
			const amount = (state: string) =>
				document.querySelector(`[data-state="${state}"] b`)?.textContent;

			expect(document.querySelectorAll('[data-item][data-found]')).toHaveLength(
				2,
			);
			expect(['all', 'found', 'missing'].map(amount)).toEqual(['3', '2', '1']);
		});
	});

	it('should have nothing to visit when no link is shown', async () => {
		const document = await page(DEX);
		const aside = document.querySelector<HTMLElement>('aside');
		const search = document.querySelector<HTMLInputElement>('[data-search]');
		const type = async (value: string) => {
			if (search) search.value = value;
			search?.dispatchEvent(
				new (document.defaultView as unknown as typeof globalThis).Event(
					'input',
				),
			);
			await new Promise((resolve) => setTimeout(resolve));
		};

		await type('nothing like this');
		expect(aside?.hidden).toBe(true);
		await type('');
		expect(aside?.hidden).toBe(false);
	});

	it('should bring the drawings in use, and the credits of who made them', async () => {
		const { html, files } = await render(['A', 'B']);
		const used = [...homes(html).values()];

		expect(files.map(({ path }) => path)).toEqual([
			'creatures/walker.png',
			...used.map((slug) => `creatures/${slug}.png`),
			'credits.html',
		]);
		const credits = files.at(-1)?.content ?? '';
		for (const slug of used) {
			const { authors } = creatures.find((one) => one.slug === slug) ?? {};
			expect(new JSDOM(credits).window.document.body.textContent).toContain(
				authors,
			);
		}
	});

	it('should have the drawing and the credit of every creature', () => {
		for (const { slug, authors, credit } of creatures) {
			expect(existsSync(`assets/creatures/${slug}.png`)).toBe(true);
			expect(authors && credit).toBeTruthy();
		}
	});

	it('should remember the links already opened and show only them', async () => {
		const document = await page(DEX);
		const click = (selector: string) =>
			document.querySelector<HTMLElement>(selector)?.click();
		const text = (selector: string) =>
			document.querySelector(selector)?.textContent;

		click('[data-name="Ace"] [data-link]');
		expect(text('[data-found-total]')).toBe('1');
		expect(text('[data-state="missing"] b')).toBe('2');

		click('[data-state="found"]');
		expect(names(document)).toEqual(['Ace']);
		click('[data-state="missing"]');
		expect(names(document)).toEqual(['Zed', 'Blog']);
		click('[data-clear]');
		expect(names(document)).toEqual(['Zed', 'Ace', 'Blog']);

		click('[data-name="Blog"] [data-link]');
		expect(
			document.querySelector('#reading')?.hasAttribute('data-complete'),
		).toBe(true);
	});

	it('should be silent until the visitor asks for sounds', async () => {
		const document = await page(DEX);
		const speaker = document.querySelector<HTMLElement>('[data-sounds]');
		const isOn = () => speaker?.getAttribute('aria-pressed');

		expect(isOn()).toBe('false');
		speaker?.click();
		expect(isOn()).toBe('true');
		expect(document.defaultView?.localStorage.getItem('awwwesome:sounds')).toBe(
			'on',
		);
	});

	it('should visit the selected link from the menu', async () => {
		const document = await page(DEX);
		const visit = () =>
			document.querySelector('[data-visit]')?.getAttribute('aria-label');
		await Promise.resolve();
		expect(visit()).toBe('Visit Zed');
	});
});

describe('the swatch theme', () => {
	const swatch = (extras = '') => `theme: { name: swatch${extras} }`;
	const list = (...sizes: number[]) =>
		`# L\n${sizes.map((size, s) => `## S${s}\n${Array.from({ length: size }, (_, i) => `- [L${s}-${i}](https://a.dev/${s}/${i})\n`).join('')}`).join('')}`;
	const samples = (document: Document) =>
		[...document.querySelectorAll<HTMLElement>('main [data-item]')].map(
			(item) => item.style.getPropertyValue('--sample'),
		);
	const nameOf = (item: Element) =>
		item.querySelector<HTMLElement>('.code')?.dataset.color;

	it('should give each section a scale from light to dark', async () => {
		const colors = samples(await page(swatch(), list(3, 3)));

		expect(new Set(colors).size).toBe(6);
		expect(colors.every((color) => /^#[0-9a-f]{6}$/.test(color))).toBe(true);
		const light = colors.map((color) => toOklab(color)[0]);
		expect(light.slice(0, 3)).toEqual(light.slice(0, 3).sort().reverse());
		expect(light.slice(3)).toEqual(light.slice(3).sort().reverse());
	});

	it('should start from the color that the owner chose', async () => {
		const [color = ''] = samples(
			await page(swatch(', color: "#2563eb"'), list(1, 1)),
		);

		expect(Math.abs(hueOf(color) - hueOf('#2563eb'))).toBeLessThan(3);
	});

	it('should number the samples and count a subsection with its section', async () => {
		const document = await page(swatch());
		const codes = [...document.querySelectorAll<HTMLElement>('.code')];

		expect(codes.map(({ dataset }) => dataset.code)).toEqual([
			'1.01',
			'1.02',
			'2.01',
		]);
	});

	it('should use each color of Sanzo Wada once, with its name', async () => {
		const document = await page(swatch(', palette: wada'), list(80, 79));
		const items = [...document.querySelectorAll('main [data-item]')];

		expect(new Set(items.map(nameOf)).size).toBe(159);
		expect(items.map(nameOf)).not.toContain(undefined);
	});

	it('should repeat colors only far from each other in a long list', async () => {
		const colors = samples(
			await page(swatch(', palette: wada'), list(...Array(10).fill(24))),
		);

		expect(colors).toHaveLength(240);
		for (let start = 0; start < colors.length; start += 8) {
			expect(new Set(colors.slice(start, start + 8)).size).toBe(8);
		}
	});

	it('should not find a link by the name of its color', async () => {
		const document = await page(swatch(', palette: wada'), list(2, 2));
		const item = document.querySelector('main [data-item]');
		search(document, String(item && nameOf(item)));

		expect(names(document)).toEqual([]);
	});

	it('should keep the colors of the sections with other groupings', async () => {
		const colorOf = async (extras: string) =>
			(await page(MARKERS + swatch(extras)))
				.querySelector<HTMLElement>('[data-name=Blog]')
				?.style.getPropertyValue('--sample');

		expect(await colorOf(', groupBy: marker')).toBe(await colorOf(''));
		expect(await colorOf(', groupBy: none')).toBe(await colorOf(''));
	});
});

it('should not run anything written in the list', async () => {
	const { html } = await renderSite(
		`# <script>alert(1)</script> "x"

## A</style><script>alert(2)</script>
- [<img src=x onerror=alert(3)>B"onclick="alert(4)](https://b.dev) - \`<script>alert(5)</script>\` [x](javascript:alert(6))`,
		readConfig('title: "</title><script>alert(7)</script>"'),
		SOURCE,
	);
	const { document } = new JSDOM(html).window;

	expect(document.querySelectorAll('script')).toHaveLength(4);
	expect(
		document.querySelectorAll('[onclick], [onerror], [href^="javascript"]'),
	).toHaveLength(0);
});

it('should end the head with the markup of the owner of the site', async () => {
	const head = '<meta name="mine" content="1">\n<style>a{color:red}</style>\n';
	const config = readConfig('theme: { head: head.html }');
	const without = await renderSite(LIST, config, SOURCE);
	const { html } = await renderSite(
		LIST,
		config,
		SOURCE,
		'',
		undefined,
		'',
		head,
	);

	expect(without.html).toContain('</style>\n</head>');
	expect(html).toBe(without.html.replace('</head>', `${head}</head>`));
});

describe('configuration', () => {
	it('should work without a file', () => {
		const { theme, settings } = readConfig('');
		expect([theme.name, settings.mode]).toEqual(['classic', 'dark']);
	});

	it.each([
		['theme: { name: neon }', 'Use classic, guide, terminal, poster, table'],
		['theme:\n  color: #fff', 'between quotes'],
		['theme: { colour: "#fff" }', "'colour'"],
		['theme: { groupBy: color }', 'theme.groupBy'],
		['theme: { name: guide, bands: ["#fff"] }', "'bands'"],
		['theme: { head: 1 }', 'theme.head'],
		['theme: { name: profile, avatar: me.png }', 'theme.avatar'],
		['theme: { name: profile, avatar: "http://a.dev/b" }', 'https://'],
		['theme: { name: profile, buttons: big }', 'theme.buttons'],
		['theme: { name: toolbox, tile: photo }', 'theme.tile'],
		['theme: { name: swatch, palette: neon }', 'theme.palette'],
		['theme: { name: toolbox, icons: { A: 1 } }', 'theme.icons.A'],
	])('should explain what is wrong in %j', (yaml, message) => {
		expect(() => readConfig(yaml)).toThrow(message);
	});

	it('should keep the common settings when switching themes', () => {
		const yaml = 'theme: { name: classic, icon: "🔍", color: "#123456" }';
		expect(readConfig(yaml, 'poster').settings).toMatchObject({
			name: 'poster',
			color: '#123456',
			font: 'archivo',
		});
		expect(
			readConfig('theme: { file: mine.html, head: head.html }', 'poster')
				.settings,
		).toMatchObject({ name: 'poster', head: 'head.html' });
	});
});
