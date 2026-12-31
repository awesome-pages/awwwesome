import {
	type DomainV1,
	parseMarkdown,
	SiteConfigV1Schema,
} from '@awesome-pages/parser/core';
import { parse } from 'yaml';
import { type ConfigDraft, readConfig } from '../../src';
import { isRemote, isWebPage, toRaw } from '../../src/remote';
import type { Address, Place } from './address';
import { CONFIG_FILE, findBranch } from './github';
import { ListProblem } from './problem';
import { OTHER_WORKFLOW_FILE, usesAction, WORKFLOW_FILE } from './workflow';

interface Workflow {
	file: string;
	exists: boolean;
}

/** A list ready to be configured, wherever it came from. */
export interface List {
	markdown: string;
	/** For the parser, such as "github:owner/repository@HEAD:README.md" */
	source: string;
	/** The file with the list: a path in the repository or a full address */
	path: string;
	/** Where it was loaded from, or null for bookmarks */
	address: string | null;
	/** "owner/repository", or null when the list is not on GitHub */
	repository: string | null;
	/** Where the file goes, when there is a repository */
	branch?: string;
	/** The repository already has the file, even if it is not valid */
	hasFile?: boolean;
	/** The workflow that publishes the site, or where to create it */
	workflow?: Workflow;
	links: number;
	/** How many of the links have a description, from 0 to 1 */
	described?: number;
	/** How many of them are scientific papers, from 0 to 1 */
	papers?: number;
	/** How many of them are not in GitHub, from 0 to 1 */
	websites?: number;
	/** The ones inside another have a depth, from 1 */
	sections: { title: string; links: number; depth?: number }[];
	/** What the site shows when nothing is configured */
	title: string;
	description: string;
	markers: Record<string, string>;
	hidden: string[];
	/** The configuration that the repository already has */
	existing?: ConfigDraft;
	notice?: string;
}

const raw = (repository: string, { ref, path }: Place) =>
	`https://raw.githubusercontent.com/${[repository, ref, path]
		.map((part) => part.split('/').map(encodeURIComponent).join('/'))
		.join('/')}`;

async function request(url: string) {
	try {
		return await fetch(url);
	} catch {
		const { host } = new URL(url);
		throw new ListProblem(
			'download',
			host.endsWith('github.com') || host.endsWith('githubusercontent.com')
				? 'GitHub did not answer. Check your connection and try again.'
				: `${host} did not answer, or does not let other websites read its files. A file on GitHub always works.`,
		);
	}
}

/** The text of a file, or null if it does not exist. */
async function fetchText(url: string) {
	const response = await request(url);
	if (response.ok) return response.text();
	if (response.status === 404 || response.status === 410) return null;
	throw new ListProblem(
		'download',
		response.status === 429
			? 'There were too many requests from your network. Try again in a few minutes.'
			: `${new URL(url).host} answered with error ${response.status}.`,
	);
}

async function askGitHub(path: string) {
	const answer = await request(`https://api.github.com/repos/${path}`);
	if (answer.status === 403 || answer.status === 429) {
		throw new ListProblem(
			'download',
			'GitHub is limiting requests from your network. Try again in a few minutes.',
		);
	}
	return answer.ok ? answer.json() : null;
}

interface Found extends Place {
	markdown: string;
}

async function findFile(
	repository: string,
	places: Place[],
): Promise<Found | null> {
	for (const place of places) {
		const markdown = await fetchText(raw(repository, place));
		if (markdown !== null) return { ...place, markdown };
	}
	return null;
}

async function findReadme(
	repository: string,
	folders: Place[],
): Promise<Found | null> {
	const usual = ['README.md', 'readme.md'].flatMap((name) =>
		folders.map(({ ref, path }) => ({
			ref,
			path: path ? `${path.replace(/\/$/, '')}/${name}` : name,
		})),
	);
	const found = await findFile(repository, usual);
	if (found) return found;
	// Another name, such as README.markdown: only the API knows which
	for (const { ref, path } of folders) {
		const folder = path.split('/').map(encodeURIComponent).join('/');
		const readme = await askGitHub(
			`${repository}/readme/${folder}?ref=${encodeURIComponent(ref)}`,
		);
		if (readme) return findFile(repository, [{ ref, path: readme.path }]);
	}
	return null;
}

/** Says what is missing: the repository, the file or the README. */
async function explainMissing(
	repository: string,
	{ path }: Place,
	isFile: boolean,
) {
	const exists = await askGitHub(repository);
	return new ListProblem(
		'missing',
		!exists
			? `The repository ${repository} does not exist or is private.`
			: isFile
				? `The repository ${repository} exists, but the file ${path} does not. Check the branch and the name, including capital letters.`
				: path
					? `There is no README in the folder ${path} of ${repository}. Use the address of the .md file.`
					: `The repository ${repository} has no README. Use the address of the .md file.`,
	);
}

export async function loadList(address: Address): Promise<List> {
	return 'url' in address ? loadUrl(address.url) : loadFromGitHub(address);
}

async function loadUrl(url: string): Promise<List> {
	const markdown = await fetchText(url);
	if (markdown === null) {
		throw new ListProblem(
			'missing',
			`${new URL(url).host} answered that this file does not exist.`,
		);
	}
	return { ...(await describeList(markdown, url, url)), address: url };
}

async function loadFromGitHub({
	id,
	repository,
	isFile,
	places: possible,
}: Extract<Address, { repository: string }>): Promise<List> {
	const places = await settle(repository, possible);
	const [first] = places;
	if (!first) throw new Error('An address always has a place');

	// Without a file or folder in the address, the repository says which it is
	const isRoot = first.path === '';
	const rootFile = isRoot ? await readExisting(repository, first.ref) : null;
	const chosen = rootFile?.draft?.source;
	if (chosen && isRemote(chosen)) {
		const url = toRaw(chosen);
		const [list, branch, workflow] = await Promise.all([
			loadUrl(url),
			branchOf(repository, first.ref),
			findWorkflow(repository, first.ref),
		]);
		return withFile(
			{ ...list, path: chosen, address: id, repository, workflow },
			branch,
			rootFile,
		);
	}

	const wanted = chosen ? [{ ref: first.ref, path: chosen }] : places;
	const isExact = isFile || chosen !== undefined;
	const found = isExact
		? await findFile(repository, wanted)
		: await findReadme(repository, wanted);
	if (!found) {
		throw await explainMissing(repository, wanted[0] ?? first, isExact);
	}

	const [described, file, branch, workflow] = await Promise.all([
		describeList(
			found.markdown,
			`github:${repository}@${found.ref}:${found.path}`,
			found.path,
		),
		rootFile ?? readExisting(repository, found.ref),
		branchOf(repository, found.ref),
		findWorkflow(repository, found.ref),
	]);
	return withFile(
		{ ...described, address: id, repository, workflow },
		branch,
		file,
	);
}

const COMMIT = /^[0-9a-f]{40}$/;

/** In "feat/x/list.md", only GitHub knows where the name of the branch ends. */
async function settle(repository: string, places: Place[]): Promise<Place[]> {
	const [first] = places;
	if (!first || places.length === 1) return places;
	if (/^(?:main|master)$/.test(first.ref) || COMMIT.test(first.ref)) {
		return [first];
	}
	const answer = await askGitHub(
		`${repository}/git/matching-refs/heads/${encodeURIComponent(first.ref)}`,
	).catch(() => null);
	const branches: { ref: string }[] = answer ?? [];
	const real = places.find(({ ref }) =>
		branches.some((branch) => branch.ref === `refs/heads/${ref}`),
	);
	return [real ?? first];
}

/** A commit cannot receive files, so they go to the main branch. */
const branchOf = (repository: string, ref: string) =>
	ref === 'HEAD' || COMMIT.test(ref) ? findBranch(repository) : ref;

/** Never takes the place of a workflow that does something else. */
async function findWorkflow(
	repository: string,
	ref: string,
): Promise<Workflow> {
	const read = (path: string) =>
		fetchText(raw(repository, { ref, path })).catch(() => null);
	const usual = await read(WORKFLOW_FILE);
	if (usual === null) return { file: WORKFLOW_FILE, exists: false };
	if (usesAction(usual)) return { file: WORKFLOW_FILE, exists: true };
	const other = await read(OTHER_WORKFLOW_FILE);
	return { file: OTHER_WORKFLOW_FILE, exists: other !== null };
}

interface Existing {
	draft?: ConfigDraft;
	problem?: string;
}

/** The configuration that is in the repository, or null without one. */
async function readExisting(
	repository: string,
	ref: string,
): Promise<Existing | null> {
	const yaml = await fetchText(
		raw(repository, { ref, path: CONFIG_FILE }),
	).catch(() => null);
	if (yaml === null) return null;
	try {
		return { draft: readDraft(yaml) };
	} catch (error) {
		return { problem: (error as Error).message };
	}
}

function withFile(list: List, branch: string, file: Existing | null): List {
	const base = { ...list, branch, hasFile: file !== null };
	if (file?.problem) {
		return {
			...base,
			notice: `The awwwesome.yml of this repository has a problem and was ignored. ${file.problem}`,
		};
	}
	if (!file?.draft) return base;
	const current = file.draft.source ?? 'README.md';
	const isSame = file.draft.source
		? current === list.path
		: /^readme\.md$/i.test(list.path);
	if (!isSame) {
		return {
			...base,
			notice: `This repository already has a site made from ${current}. Updating its awwwesome.yml changes the site to ${list.path}.`,
		};
	}
	const { file: template } = file.draft.settings;
	if (typeof template === 'string') {
		return {
			...base,
			existing: file.draft,
			notice: `This repository draws its site with its own theme, ${template}. Updating its awwwesome.yml changes the site to the theme chosen here.`,
		};
	}
	return { ...base, existing: file.draft };
}

/** The opposite of writeConfig. Throws when the file is not valid. */
export function readDraft(yaml: string): ConfigDraft {
	readConfig(yaml);
	const { read, theme, ...rest } = parse(yaml) ?? {};
	const { name = 'classic', ...settings } = theme ?? {};
	return { ...rest, ...read, theme: name, settings };
}

/** Links of a section, including the ones in its subsections. */
function countLinks(domain: DomainV1) {
	const counts = new Map<string, number>();
	const parents = new Map(domain.sections.map((s) => [s.id, s.parentId]));
	for (const item of domain.items) {
		if (!item.url) continue;
		let id: string | null | undefined = item.sectionId;
		while (id) {
			counts.set(id, (counts.get(id) ?? 0) + 1);
			id = parents.get(id);
		}
	}
	return counts;
}

const PAPERS =
	/^https?:\/\/(?:[\w-]+\.)*(?:arxiv|doi|openreview|aclanthology|aclweb|biorxiv|semanticscholar|usenix|neurips|nips|mlr|ieee|acm|thecvf|nature)\.(?:org|net|com|cc|press)\//i;

export async function describeList(
	markdown: string,
	source: string,
	path = 'README.md',
): Promise<List> {
	checkContent(markdown, path);
	const standard = SiteConfigV1Schema.parse({}).read;
	const [everything, shown] = await Promise.all([
		parseMarkdown(markdown, { source, read: { hide: [] } }),
		parseMarkdown(markdown, { source, read: standard }),
	]);
	const items = shown.items.filter(({ url }) => url);
	const links = items.length;
	if (links === 0) {
		throw new ListProblem(
			'content',
			/<(?:a|li|td)[\s>]/i.test(markdown)
				? 'Its links are written in HTML, and only lists in Markdown are supported for now.'
				: 'It has no list of links. Each link must be an item, such as “- [Name](https://example.com) - Description”.',
		);
	}

	const counts = countLinks(everything);
	const titles = new Set(shown.sections.map(({ title }) => title));
	const isHidden = (id: string | null | undefined): boolean => {
		const section = everything.sections.find((s) => s.id === id);
		return section !== undefined && !titles.has(section.title);
	};
	const parents = new Map(everything.sections.map((s) => [s.id, s.parentId]));
	const depthOf = (id: string): number => {
		const parent = parents.get(id);
		return parent ? depthOf(parent) + 1 : 0;
	};
	const sections = everything.sections.flatMap(({ id, title }) => {
		const count = counts.get(id) ?? 0;
		const depth = depthOf(id);
		return count > 0
			? [{ title, links: count, ...(depth > 0 && { depth }) }]
			: [];
	});

	const share = (test: (item: (typeof items)[number]) => unknown) =>
		items.filter(test).length / links;

	return {
		markdown,
		source,
		path,
		address: null,
		repository: null,
		links,
		described: share(({ descriptionHtml }) => descriptionHtml),
		papers: share(({ url, links = [] }) =>
			[url, ...links.map((link) => link.url)].some((address) =>
				PAPERS.test(address ?? ''),
			),
		),
		websites: share(({ url }) => !/^https?:\/\/github\.com\//i.test(url ?? '')),
		sections,
		title: shown.meta.title ?? '',
		description: shown.meta.description ?? '',
		markers: findMarkers(markdown, shown),
		hidden: everything.sections
			.filter(
				({ id, parentId }) =>
					isHidden(id) && !isHidden(parentId) && (counts.get(id) ?? 0) > 0,
			)
			.map(({ title }) => title),
	};
}

const OTHER_FORMATS =
	/\.(rst|adoc|asciidoc|org|textile|html?|json|ya?ml|csv|xml|pdf|png|jpe?g)(?:[?#].*)?$/i;

/** Finds out why a file is not Markdown, before looking for links in it. */
function checkContent(text: string, path: string) {
	const format = path.match(OTHER_FORMATS)?.[1];
	const reason = isWebPage(text)
		? 'It is a web page, not a Markdown file. If the page shows the file, use the address of its “Raw” button.'
		: format || text.includes('\0')
			? `Only Markdown is supported, and this is ${format ? `a .${format.toLowerCase()} file` : 'another kind of file'}.`
			: text.trim() === '' && 'It is empty.';
	if (reason) throw new ListProblem('content', reason);
}

const MAX_MARKERS = 12;

/** The symbols of the list and, if it has a legend, what they mean. */
function findMarkers(markdown: string, domain: DomainV1) {
	const uses = new Map<string, number>();
	for (const { markers = [] } of domain.items) {
		for (const symbol of markers) uses.set(symbol, (uses.get(symbol) ?? 0) + 1);
	}
	const symbols = [...uses]
		.filter(([, count]) => count > 1)
		.sort((a, b) => b[1] - a[1])
		.slice(0, MAX_MARKERS)
		.map(([symbol]) => symbol);
	const legend = readLegend(markdown, symbols);
	// With a legend, any other symbol is just part of the text
	return legend.size > 0
		? Object.fromEntries(legend)
		: Object.fromEntries(symbols.map((symbol) => [symbol, '']));
}

/** A legend is a line without links that names two or more of the symbols. */
export function readLegend(markdown: string, symbols: string[]) {
	const labels = new Map<string, string>();
	for (const line of markdown.split('\n')) {
		if (/\]\(|https?:/.test(line)) continue;
		const found = symbols
			.map((symbol) => ({ symbol, at: line.indexOf(symbol) }))
			.filter(({ at }) => at >= 0)
			.sort((a, b) => a.at - b.at);
		if (found.length < 2) continue;

		for (const [index, { symbol, at }] of found.entries()) {
			const text = line
				.slice(at + symbol.length, found[index + 1]?.at)
				.replace(/\([^)]*\)?/g, '')
				.replace(/[*_`|]/g, '')
				.replace(/\uFE0F/g, '')
				.replace(/^[\s:=\-–—]+|[\s:;,.·•/\-–—]+$/g, '');
			if (text && text.length <= 40) {
				labels.set(symbol, text[0]?.toUpperCase() + text.slice(1));
			}
		}
		if (labels.size > 0) break;
	}
	return labels;
}
