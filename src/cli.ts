#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { build } from './build';
import { themes } from './themes';

const HELP = `Usage: awwwesome build [folder] [options]

Turns the awesome list in a folder into a website. The settings come from
awwwesome.yml, if there is one in the folder.

Options:
  -o, --out <folder>        Where to write the site (default: dist)
  -t, --theme <name>        ${themes.map(({ name }) => name).join(', ')}
  -r, --repository <name>   owner/repository on GitHub (default: detected)
  -u, --url <address>       Where the site will be, for the canonical address
                            and the sitemap
  -h, --help                Shows this text
`;

function git(directory: string, ...args: string[]): string | undefined {
	try {
		return execFileSync('git', args, {
			cwd: directory,
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore'],
		}).trim();
	} catch {
		return undefined;
	}
}

const detectRepository = (directory: string) =>
	process.env.GITHUB_REPOSITORY ??
	git(directory, 'remote', 'get-url', 'origin')?.match(
		/github\.com[:/](.+?\/.+?)(?:\.git)?\/?$/,
	)?.[1];

/** In a pull request nothing is published, but the last site is still there. */
function publishedBy(repository?: string): string | undefined {
	const [owner, name] = repository?.toLowerCase().split('/') ?? [];
	if (!process.env.GITHUB_ACTIONS || !owner || !name) return undefined;
	const site = `${owner}.github.io`;
	return `https://${site}/${name === site ? '' : `${name}/`}`;
}

async function main() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
			out: { type: 'string', short: 'o', default: 'dist' },
			theme: { type: 'string', short: 't' },
			repository: { type: 'string', short: 'r' },
			url: { type: 'string', short: 'u' },
			help: { type: 'boolean', short: 'h' },
		},
	});
	const [command, folder = '.'] = positionals;
	if (values.help || command !== 'build') {
		console.log(HELP);
		if (!values.help) process.exitCode = 1;
		return;
	}

	const directory = path.resolve(folder);
	const out = path.resolve(values.out);
	const repository = values.repository ?? detectRepository(directory);
	const { links, theme } = await build({
		directory,
		out,
		theme: values.theme,
		url: values.url,
		previous: values.url || publishedBy(repository),
		repository,
		folder: git(directory, 'rev-parse', '--show-prefix'),
	});
	console.log(
		`${links} links, theme ${theme}: ${path.join(out, 'index.html')}`,
	);
	if (links === 0) {
		console.error('No links were found in the list. Is it written in HTML?');
		process.exitCode = 1;
	}
}

main().catch((error: Error) => {
	console.error(error.message);
	process.exitCode = 1;
});
