import {
	mkdir,
	mkdtemp,
	readdir,
	readFile,
	rm,
	writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { build } from '../src/build';

const LIST = '# L\n## S\n- [A](https://a.dev) - One\n- [B](b.md) - Two\n';
const URL_OF_LIST = 'https://github.com/o/r/blob/main/docs/list.md';

let directory: string;
beforeEach(async () => {
	directory = await mkdtemp(path.join(tmpdir(), 'awwwesome-'));
});
afterEach(async () => {
	vi.unstubAllGlobals();
	await rm(directory, { recursive: true });
});

const write = (name: string, text: string) =>
	writeFile(path.join(directory, name), text);
const run = async (options = {}) => {
	const out = path.join(directory, 'out');
	await build({ directory, out, ...options });
	return readFile(path.join(out, 'index.html'), 'utf8');
};

describe('the source of the list', () => {
	it('should resolve links from the folder of the list', async () => {
		await write('README.md', LIST);

		expect(await run({ repository: 'o/r', folder: 'lists/a/' })).toContain(
			'https://github.com/o/r/blob/HEAD/lists/a/b.md',
		);
	});

	it('should download a list that is somewhere else', async () => {
		await write('awwwesome.yml', `source: ${URL_OF_LIST}`);
		const download = vi.fn(async () => new Response(LIST));
		vi.stubGlobal('fetch', download);

		expect(await run()).toContain('https://github.com/o/r/blob/main/docs/b.md');
		expect(download).toHaveBeenCalledWith(
			'https://raw.githubusercontent.com/o/r/main/docs/list.md',
		);
	});

	it.each([
		[new Response('', { status: 404 }), 'answered with error 404'],
		[new Response('<!doctype html><p>'), 'is a web page'],
	])('should explain why the download failed', async (answer, message) => {
		await write('awwwesome.yml', 'source: https://example.com/list.md');
		vi.stubGlobal('fetch', async () => answer);

		await expect(run()).rejects.toThrow(message);
	});
});

describe('a theme that the owner of the list wrote', () => {
	it('should read the template beside the configuration', async () => {
		await write('README.md', LIST);
		await write('awwwesome.yml', 'theme: { file: themes/mine.html }');
		await mkdir(path.join(directory, 'themes'));
		await write('themes/mine.html', '<h1>{{ site.title }}</h1>{% seo %}');

		const html = await run({ repository: 'o/r', url: 'https://example.com' });

		expect(html).toContain('<h1>L</h1><title>L</title>');
		expect(html).toContain(
			'<link rel="canonical" href="https://example.com/">',
		);
	});

	it('should explain that the template could not be read', async () => {
		await write('README.md', LIST);
		await write('awwwesome.yml', 'theme: { file: theme.html }');

		await expect(run({ repository: 'o/r' })).rejects.toThrow(
			`theme.file: the theme ${path.join(directory, 'theme.html')} could not be read`,
		);
	});

	it('should keep the example of the documentation working', async () => {
		const out = path.join(directory, 'out');
		const { links } = await build({ directory: 'examples/own-theme', out });
		const html = await readFile(path.join(out, 'index.html'), 'utf8');

		expect(html).toContain('<h1>Awesome List Tools</h1>');
		expect(html.match(/<li>/g)).toHaveLength(links);
		expect(html).not.toContain('<ul>\n\n</ul>');
	});
});

describe('icons of the websites', () => {
	const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

	it('should be downloaded once, beside the page', async () => {
		await write(
			'README.md',
			'# L\n## S\n- [A](https://a.dev/x)\n- [B](https://a.dev/y)\n- [C](https://c.dev)\n- [D](https://d.dev)\n',
		);
		await write('awwwesome.yml', 'theme: { name: toolbox, tile: favicon }');
		const answers: Record<string, BodyInit> = {
			'https://a.dev/': '<link rel="icon" sizes="32x32" href="/a.png?x&amp;y">',
			'https://a.dev/a.png?x&y': PNG,
			// Not a picture, whatever it says
			'https://c.dev/favicon.ico': '<svg onload="alert(1)"></svg>',
		};
		const download = vi.fn(async (url: string) =>
			url in answers
				? new Response(answers[url])
				: new Response('', { status: 404 }),
		);
		vi.stubGlobal('fetch', download);

		const html = await run();

		expect(html.match(/src="favicons\/a\.dev\.png"/g)).toHaveLength(2);
		expect(html).not.toMatch(/favicons\/[cd]\.dev/);
		const folder = path.join(directory, 'out/favicons');
		expect(await readdir(folder)).toEqual(['a.dev.png']);
		expect(new Uint8Array(await readFile(`${folder}/a.dev.png`))).toEqual(PNG);
		const asked = download.mock.calls.map(([url]) => url);
		expect(asked.filter((url) => url === 'https://a.dev/')).toHaveLength(1);
	});
});

describe('creatures of the links', () => {
	const slugOf = (html: string) => html.match(/data-creature="([\w-]+)"/)?.[1];

	it('should come with the page, and stay the ones that are online', async () => {
		await write('README.md', LIST);
		await write('awwwesome.yml', 'theme: { name: dex }');
		const published =
			'<li data-creature="tux"><a data-link href="https://a.dev">';
		const download = vi.fn(async () => new Response(published));
		vi.stubGlobal('fetch', download);

		const html = await run({ url: 'https://example.com/list' });

		expect(slugOf(html)).toBe('tux');
		expect(download).toHaveBeenCalledTimes(1);
		const files = await readdir(path.join(directory, 'out/creatures'));
		expect(files.sort()).toEqual(['tux.png', 'walker.png']);
		expect(
			await readFile(path.join(directory, 'out/credits.html'), 'utf8'),
		).toContain('Tux');
	});

	it('should be chosen again when the site is not online yet', async () => {
		await write('README.md', LIST);
		await write('awwwesome.yml', 'theme: { name: dex }');
		vi.stubGlobal('fetch', async () => new Response('', { status: 404 }));

		expect(slugOf(await run({ url: 'https://example.com' }))).toBeTruthy();
	});

	it('should be chosen again when the page online stops in the middle', async () => {
		await write('README.md', LIST);
		await write('awwwesome.yml', 'theme: { name: dex }');
		const broken = new ReadableStream({
			start: (stream) => stream.error(new Error('timeout')),
		});
		vi.stubGlobal('fetch', async () => new Response(broken));
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

		expect(slugOf(await run({ url: 'https://example.com' }))).toBeTruthy();
		expect(warn).toHaveBeenCalledTimes(1);
	});
});

describe('a file for the head of the page', () => {
	it('should read the file beside the configuration', async () => {
		await write('README.md', LIST);
		await write('awwwesome.yml', 'theme: { head: parts/head.html }');
		await mkdir(path.join(directory, 'parts'));
		await write('parts/head.html', '<meta name="mine" content="{{ 1 }}">\n');

		expect(await run()).toContain(
			'</style>\n<meta name="mine" content="{{ 1 }}">\n</head>',
		);
	});

	it('should explain that the file could not be read', async () => {
		await write('README.md', LIST);
		await write('awwwesome.yml', 'theme: { head: head.html }');

		await expect(run()).rejects.toThrow(
			`theme.head: the file ${path.join(directory, 'head.html')} could not be read`,
		);
	});

	it('should leave alone the head of a theme that the owner wrote', async () => {
		await write('README.md', LIST);
		await write('awwwesome.yml', 'theme: { file: mine.html, head: no.html }');
		await write('mine.html', '<head></head>{{ site.title }}');

		expect(await run()).toBe('<head></head>L');
	});
});

it('should read only what is between the comments of the README', async () => {
	await write(
		'README.md',
		`# L

> About it

- [Badge](https://badge.dev)

<!-- awesome-pages:start -->
## S
- [A](https://a.dev)
<!--awesome-pages:ignore:start-->
- [B](https://b.dev)
<!--awesome-pages:ignore:end-->
<!-- awesome-pages:end -->

## Sponsors
- [C](https://c.dev)
`,
	);

	const html = await run();

	expect(html.match(/data-name="[^"]*"/g)).toEqual(['data-name="A"']);
	expect(html).toContain('<h1>L</h1>');
	expect(html).toContain('content="About it"');
});
