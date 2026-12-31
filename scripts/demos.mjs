// Makes the demos of the configurator: whole sites, with the pictures that its
// preview cannot download. They are not in the repository, because the pictures
// belong to other websites. Run it before `pnpm app:build`, to publish them.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openExamples } from './examples.mjs';

const SITE = 'https://awwwesome.pages.dev';

const folder = await mkdtemp(path.join(tmpdir(), 'awwwesome-'));
const examples = await openExamples();
try {
	await rm('app/public/demos', { recursive: true, force: true });
	for (const example of examples.EXAMPLES.filter(({ demo }) => demo)) {
		const { theme } = example;
		const out = path.resolve('app/public/demos', theme);
		// With its address, the pictures already published are not downloaded again
		const url = `${SITE}/demos/${theme}/`;
		await examples.build(example, path.join(folder, theme), out, '-u', url);
		console.log(theme, out);
	}
} finally {
	await examples.close();
	await rm(folder, { recursive: true, force: true });
}
