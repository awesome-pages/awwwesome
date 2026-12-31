import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';
import { build } from './picture.mjs';

/** The examples of the configurator, read with its own code, so that the sites
 * made from them are what it does. */
export async function openExamples() {
	const vite = await createServer({
		root: 'app',
		server: { middlewareMode: true, hmr: false, ws: false },
		appType: 'custom',
		logLevel: 'error',
	});
	const load = (file) => vite.ssrLoadModule(`/src/${file}`);
	const { EXAMPLES, applyExample, countOf } = await load('examples.ts');
	const { readAddress } = await load('address.ts');
	const { loadList } = await load('list.ts');
	const { draftToYaml, startDraft } = await load('draft.ts');
	return {
		EXAMPLES,
		countOf,
		/** Writes the list, as it is on GitHub now, in a folder, and its site in
		 * another one. */
		async build(example, source, out, ...options) {
			const list = await loadList(readAddress(example.repository));
			const yaml = draftToYaml(applyExample(startDraft(list), example), list);
			const file = path.join(source, list.path);
			if (!file.startsWith(source + path.sep)) throw new Error(list.path);
			await mkdir(path.dirname(file), { recursive: true });
			await writeFile(file, list.markdown);
			await writeFile(path.join(source, 'awwwesome.yml'), yaml);
			const name = example.repository.split('/').slice(0, 2).join('/');
			build(source, '-r', name, '-o', out, ...options);
		},
		close: () => vite.close(),
	};
}
