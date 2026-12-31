import { access, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasTemplate, readConfig } from './config';
import { downloadFavicons, type Favicon } from './favicons';
import type { FontFile } from './fonts';
import { openPictures, PICTURES_FILE } from './pictures';
import { downloadPreviews, type PreviewFile } from './previews';
import { isRemote, isWebPage, toRaw } from './remote';
import { renderSite } from './render';
import { seoFiles, toAddress } from './seo';

export const CONFIG_FILES = ['awwwesome.yml', 'awwwesome.yaml'];

async function readFirst(directory: string, names: string[]) {
	for (const name of names) {
		try {
			return await readFile(path.join(directory, name), 'utf8');
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
		}
	}
	return '';
}

/** The action brings the fonts beside its script. Elsewhere, they are packages */
async function locate({ path: name, module }: FontFile) {
	const beside = fileURLToPath(new URL(name, import.meta.url));
	return access(beside).then(
		() => beside,
		() => fileURLToPath(import.meta.resolve(module)),
	);
}

/** Beside the script of the action, or in the folder of this package */
async function locateAsset(name: string) {
	const beside = fileURLToPath(new URL(name, import.meta.url));
	return access(beside).then(
		() => beside,
		() => fileURLToPath(new URL(`../assets/${name}`, import.meta.url)),
	);
}

const TIMEOUT = 10_000;

/** What is online now. A site that is not published yet has no page. */
async function readPublished(address?: string) {
	if (!address) return '';
	try {
		const response = await fetch(address, {
			signal: AbortSignal.timeout(TIMEOUT),
		});
		// The answer can also stop in the middle of the page
		if (response.ok) return await response.text();
		if (response.status === 404) return '';
	} catch {}
	console.warn(`${address} could not be read: creatures may change of link`);
	return '';
}

export interface BuildOptions {
	/** Folder with the list and, if there is one, its configuration */
	directory: string;
	out: string;
	/** "owner/repository", for the links to GitHub */
	repository?: string;
	/** Where the directory is in the repository, if it is not the root */
	folder?: string;
	/** Used instead of the one in the configuration */
	theme?: string;
	/** Where the site will be. Without it, there is no canonical nor sitemap */
	url?: string;
	/** Where the last build is online, if it is not in that address */
	previous?: string;
}

async function readList(
	directory: string,
	file: string,
	repository?: string,
	folder = '',
) {
	const list = path.join(directory, file);
	const markdown = await readFile(list, 'utf8').catch(() => {
		throw new Error(`source: the list ${list} could not be read`);
	});
	const place = path.posix.join(folder, file);
	return {
		markdown,
		source: repository ? `github:${repository}@HEAD:${place}` : `local:${file}`,
	};
}

/** A file that the configuration names, and that is beside it. */
async function readBeside(directory: string, file: string, what: string) {
	const place = path.join(directory, file);
	return readFile(place, 'utf8').catch(() => {
		throw new Error(`${what} ${place} could not be read`);
	});
}

async function download(url: string) {
	const response = await fetch(url).catch(() => {
		throw new Error(`source: ${url} did not answer`);
	});
	if (!response.ok) {
		throw new Error(`source: ${url} answered with error ${response.status}`);
	}
	const markdown = await response.text();
	if (isWebPage(markdown)) {
		throw new Error(`source: ${url} is a web page, not a Markdown file`);
	}
	return { markdown, source: url };
}

export async function build({
	directory,
	out,
	repository,
	folder,
	theme,
	url,
	previous = url,
}: BuildOptions) {
	const address = url ? toAddress(url) : undefined;
	const config = readConfig(await readFirst(directory, CONFIG_FILES), theme);
	const { markdown, source } = isRemote(config.source)
		? await download(toRaw(config.source))
		: await readList(directory, config.source, repository, folder);

	let template: string | undefined;
	let head: string | undefined;
	if (hasTemplate(config)) {
		// A page that the owner wrote already has its head
		const { file } = config.theme;
		template = await readBeside(directory, file, 'theme.file: the theme');
	} else if (config.settings.head) {
		const file = config.settings.head;
		head = await readBeside(directory, file, 'theme.head: the file');
	}

	const published = previous ? toAddress(previous) : undefined;
	const pictures = openPictures(async (file) => {
		try {
			return await readFile(path.join(out, file));
		} catch {}
		try {
			if (!published) return undefined;
			const response = await fetch(new URL(file, published), {
				signal: AbortSignal.timeout(TIMEOUT),
			});
			if (response.ok) return new Uint8Array(await response.arrayBuffer());
		} catch {}
		return undefined;
	});
	let favicons = new Map<string, Favicon>();
	let previews = new Map<string, PreviewFile>();
	const site = await renderSite(
		markdown,
		config,
		source,
		undefined,
		address,
		template,
		head,
		{
			async findFavicons(items) {
				favicons = await downloadFavicons(items, pictures);
				return new Map([...favicons].map(([url, { path }]) => [url, path]));
			},
			async findPreviews(groups, amount) {
				previews = await downloadPreviews(groups, amount, pictures);
				return previews;
			},
			async previousPage() {
				return (await readFirst(out, ['index.html'])) || readPublished(address);
			},
		},
	);

	await mkdir(out, { recursive: true });
	await writeFile(path.join(out, 'index.html'), site.html);
	if (address) {
		for (const [name, content] of Object.entries(seoFiles(address))) {
			await writeFile(path.join(out, name), content);
		}
	}
	for (const font of site.fonts) {
		const target = path.join(out, font.path);
		await mkdir(path.dirname(target), { recursive: true });
		await copyFile(await locate(font), target);
	}
	for (const { path: name, content } of site.files) {
		const target = path.join(out, name);
		await mkdir(path.dirname(target), { recursive: true });
		if (content === undefined) await copyFile(await locateAsset(name), target);
		else await writeFile(target, content);
	}
	// Many links can have the same icon
	for (const picture of new Set([...favicons.values(), ...previews.values()])) {
		const target = path.join(out, picture.path);
		await mkdir(path.dirname(target), { recursive: true });
		await writeFile(target, picture.content);
	}
	const found = pictures.toFile();
	if (found) await writeFile(path.join(out, PICTURES_FILE), found);
	return { links: site.links, theme: config.theme.name };
}
