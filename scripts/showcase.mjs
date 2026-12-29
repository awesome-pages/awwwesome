// Takes the pictures of the showcase, with the lists as they are on GitHub now.
// Needs Chrome and, to resize them, macOS: node scripts/showcase.mjs [theme...]
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';
import { build, takePicture } from './picture.mjs';

const wanted = process.argv.slice(2);
const folder = await mkdtemp(path.join(tmpdir(), 'awwwesome-'));
// The same code of the site, so that the pictures show what it does
const vite = await createServer({
	root: 'app',
	server: { middlewareMode: true, hmr: false, ws: false },
	appType: 'custom',
	logLevel: 'error',
});
const load = (file) => vite.ssrLoadModule(`/src/${file}`);
try {
	const { EXAMPLES, applyExample, countOf } = await load('examples.ts');
	const { readAddress } = await load('address.ts');
	const { loadList } = await load('list.ts');
	const { draftToYaml, startDraft } = await load('draft.ts');

	const links = {};
	await mkdir('app/public/showcase', { recursive: true });
	for (const example of EXAMPLES) {
		const { repository, theme } = example;
		links[repository] = countOf(example);
		if (wanted.length > 0 && !wanted.includes(theme)) continue;
		const list = await loadList(readAddress(repository));
		const yaml = draftToYaml(applyExample(startDraft(list), example), list);
		const source = path.join(folder, theme);
		const file = path.join(source, list.path);
		if (!file.startsWith(source + path.sep)) throw new Error(list.path);
		await mkdir(path.dirname(file), { recursive: true });
		await writeFile(file, list.markdown);
		await writeFile(path.join(source, 'awwwesome.yml'), yaml);
		const out = path.join(folder, `${theme}-site`);
		build(source, '-r', repository, '-o', out);
		takePicture(out, `app/public/showcase/${theme}.jpg`, 1200, 750);
		const html = await readFile(path.join(out, 'index.html'), 'utf8');
		links[repository] = html.match(/<\w+ [^>]*data-item\b/g)?.length ?? 0;
		console.log(theme, repository, links[repository]);
	}
	await writeFile(
		'app/src/examples.json',
		`${JSON.stringify(links, null, '\t')}\n`,
	);
} finally {
	await vite.close();
	await rm(folder, { recursive: true, force: true });
}
