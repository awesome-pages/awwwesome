// Takes the pictures of the showcase, with the lists as they are on GitHub now,
// and puts all of them together in the one of the README.
// Needs Chrome and, to resize them, macOS: node scripts/showcase.mjs [theme...]
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';
import { build, takePicture } from './picture.mjs';

/** From the ones that differ the most to the most common ones */
const ORDER = [
	...['newspaper', 'comic', 'elements', 'wada'],
	...['arcade', 'desktop', 'swiss', 'bento'],
	...['terminal', 'poster', 'guide', 'columns'],
	...['classic', 'board', 'table', 'minimal'],
];

async function takeAll(folder) {
	const images = ORDER.map((theme) => {
		const file = path.resolve(`app/public/showcase/${theme}.jpg`);
		return `<img src="${pathToFileURL(file)}">`;
	});
	await mkdir(folder);
	await writeFile(
		path.join(folder, 'index.html'),
		`<style>
			body { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; margin: 0; padding: 24px; background: #0b1120 }
			img { width: 100%; aspect-ratio: 8 / 5; border-radius: 12px; display: block }
		</style>${images.join('')}`,
	);
	takePicture(folder, 'docs/images/themes.jpg', 1800, 1162, {
		screen: '1800,1162',
	});
}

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
		const { repository, theme, place } = example;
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
		const name = repository.split('/').slice(0, 2).join('/');
		build(source, '-r', name, '-o', out);
		takePicture(out, `app/public/showcase/${theme}.jpg`, 1200, 750, {
			place,
		});
		const html = await readFile(path.join(out, 'index.html'), 'utf8');
		links[repository] = html.match(/<\w+ [^>]*data-item\b/g)?.length ?? 0;
		console.log(theme, repository, links[repository]);
	}
	await takeAll(path.join(folder, 'all'));
	await writeFile(
		'app/src/examples.json',
		`${JSON.stringify(links, null, '\t')}\n`,
	);
} finally {
	await vite.close();
	await rm(folder, { recursive: true, force: true });
}
