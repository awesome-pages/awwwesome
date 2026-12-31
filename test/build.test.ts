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
import { openPictures } from '../src/pictures';
import { sizeOf } from '../src/previews';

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

describe('pictures of the chat theme', () => {
	/** Only the first bytes of a PNG, which have its size */
	const png = (width: number, height: number) => {
		const content = new Uint8Array(24);
		content.set([0x89, 0x50, 0x4e, 0x47]);
		new DataView(content.buffer).setUint32(16, width);
		new DataView(content.buffer).setUint32(20, height);
		return content;
	};
	const og = (image: string) => `<meta property="og:image" content="${image}">`;
	const answers: Record<string, BodyInit> = {
		'https://a.dev/': og('/wide.png'),
		'https://a.dev/wide.png': png(1200, 630),
		'https://b.dev/': og('https://b.dev/logo.png'),
		'https://b.dev/logo.png': png(500, 500),
		'https://c.dev/': og('https://a.dev/wide.png'),
		'https://github.com/Owner/one': og(
			'https://opengraph.githubassets.com/1/Owner/one',
		),
		'https://github.com/owner.png?size=64': png(64, 64),
		'https://d.dev/': og('https://d.dev/d.png'),
		'https://d.dev/d.png': png(800, 420),
	};
	const LINKS =
		'# L\n## S\n- [A](https://a.dev/)\n- [B](https://b.dev/)\n- [C](https://c.dev/)\n- [One](https://github.com/Owner/one)\n- [Two](https://github.com/owner/two)\n- [D](https://d.dev/)\n';
	const chat = async (extras: string) => {
		await write('README.md', LINKS);
		await write('awwwesome.yml', `theme: { name: chat${extras} }`);
		const download = vi.fn(async (url: string) =>
			url in answers
				? new Response(answers[url])
				: new Response('', { status: 404 }),
		);
		vi.stubGlobal('fetch', download);
		const html = await run();
		return { html, asked: download.mock.calls.map(([url]) => url) };
	};

	it('should not be downloaded unless the owner asks', async () => {
		const { html, asked } = await chat('');
		expect(html).not.toContain('<img');
		expect(asked).toEqual([]);
	});

	it('should have the picture of who owns a repository, once', async () => {
		const { html, asked } = await chat(', favicons: true');
		expect(html.match(/src="favicons\/github\.com_owner\.png"/g)).toHaveLength(
			2,
		);
		expect(asked.filter((url) => url.includes('github.com'))).toEqual([
			'https://github.com/owner.png?size=64',
		]);
	});

	it('should have preview images that say something, loaded when near', async () => {
		const { html } = await chat(', images: 6');
		const images = html.match(/<img class="preview"[^>]*>/g) ?? [];
		// Without the logo, the repeated one and the automatic one of GitHub
		expect(images).toHaveLength(2);
		for (const image of images) expect(image).toContain('loading="lazy"');
		expect(images[0]).toContain('width="1200" height="630"');
		const files = await readdir(path.join(directory, 'out/images'));
		expect(files).toHaveLength(2);
	});

	it('should respect the limit and the links left out', async () => {
		const { html, asked } = await chat(
			', images: 1, withoutImage: ["https://a.dev/"]',
		);
		expect(html.match(/class="preview"/g)).toHaveLength(1);
		expect(asked).not.toContain('https://a.dev/');
	});
});

describe('pictures of the last build', () => {
	const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
	const TODAY = new Date('2026-12-31');
	const found = async () => ({ path: 'favicons/a.dev.png', content: PNG });
	/** The files that the last build left, on the day that it was made */
	const lastBuild = async (
		find: () => Promise<Awaited<ReturnType<typeof found>> | undefined>,
		date: string,
	) => {
		const pictures = openPictures(async () => undefined, new Date(date));
		await pictures.get('icons', 'a.dev', find);
		const files: Record<string, Uint8Array> = {
			'pictures.json': new TextEncoder().encode(pictures.toFile()),
			'favicons/a.dev.png': PNG,
		};
		return async (file: string) => files[file];
	};

	it('should be used without asking the website again', async () => {
		const pictures = openPictures(await lastBuild(found, '2026-12-20'), TODAY);
		const find = vi.fn(found);
		const picture = await pictures.get('icons', 'a.dev', find);
		expect(picture?.content).toEqual(PNG);
		expect(find).not.toHaveBeenCalled();
		// It keeps its date, or it would never be old
		expect(pictures.toFile()).toContain('2026-12-20');

		await pictures.get('icons', 'new.dev', find);
		expect(find).toHaveBeenCalledTimes(1);
	});

	it('should remember for some days who has none', async () => {
		const none = async () => undefined;
		const find = vi.fn(found);
		const recent = await lastBuild(none, '2026-12-28');
		await openPictures(recent, TODAY).get('icons', 'a.dev', find);
		expect(find).not.toHaveBeenCalled();
		const old = await lastBuild(none, '2026-12-01');
		await openPictures(old, TODAY).get('icons', 'a.dev', find);
		expect(find).toHaveBeenCalledTimes(1);
	});

	it('should be renewed when old, and kept if the website is down', async () => {
		const pictures = openPictures(await lastBuild(found, '2026-10-01'), TODAY);
		const find = vi.fn(async () => undefined);
		const picture = await pictures.get('icons', 'a.dev', find);
		expect(find).toHaveBeenCalledTimes(1);
		expect(picture?.content).toEqual(PNG);
	});

	it('should not read nor write outside its folders', async () => {
		const asked: string[] = [];
		const entry = { path: 'favicons/../../secret.png', date: '2026-12-30' };
		const pictures = openPictures(async (file) => {
			asked.push(file);
			return new TextEncoder().encode(
				JSON.stringify({ icons: { 'a.dev': entry }, images: {} }),
			);
		}, TODAY);
		const picture = await pictures.get('icons', 'a.dev', async () => undefined);
		expect(picture).toBeUndefined();
		expect(asked).toEqual(['pictures.json']);
	});

	it('should come from the site that is online', async () => {
		await write('README.md', '# L\n## S\n- [A](https://a.dev)\n');
		await write('awwwesome.yml', 'theme: { name: toolbox, tile: favicon }');
		const read = await lastBuild(found, new Date().toISOString());
		const download = vi.fn(async (address: string | URL) => {
			const file = await read(String(address).replace('https://me.dev/l/', ''));
			return new Response(file as BodyInit, { status: file ? 200 : 404 });
		});
		vi.stubGlobal('fetch', download);
		const html = await run({ url: 'https://me.dev/l' });
		expect(html).toContain('src="favicons/a.dev.png"');
		expect(download.mock.calls.map(([address]) => String(address))).toEqual([
			'https://me.dev/l/pictures.json',
			'https://me.dev/l/favicons/a.dev.png',
		]);
	});
});

describe('size of a picture', () => {
	it('should be read from JPEG and WebP', () => {
		const jpeg = [0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc2, 0, 17, 8];
		expect(sizeOf(new Uint8Array([...jpeg, 2, 118, 4, 176]))).toEqual({
			width: 1200,
			height: 630,
		});
		const webp = new Uint8Array(30);
		webp.set(new TextEncoder().encode('RIFF....WEBPVP8X'));
		webp.set([0xaf, 4, 0, 0x75, 2, 0], 24);
		expect(sizeOf(webp)).toEqual({ width: 1200, height: 630 });
		expect(sizeOf(new Uint8Array([0xff, 0xd8, 0xff]))).toBeUndefined();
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
