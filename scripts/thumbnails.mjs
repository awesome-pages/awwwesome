// Takes the pictures of the themes that the configurator shows. Needs Chrome
// and, to resize them, macOS: node scripts/thumbnails.mjs [theme...]
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { themes } from '../dist/index.js';
import { build, resize, takePicture } from './picture.mjs';

const REPOSITORY = 'awesome-pages/awesome-list-tools';
const wanted = process.argv.slice(2);
const folder = await mkdtemp(path.join(tmpdir(), 'awwwesome-'));
for (const { name } of themes) {
	if (wanted.length > 0 && !wanted.includes(name)) continue;
	if (name === 'moodboard') {
		// Repositories have no pictures, so this one is of the list of websites
		// that showcase.mjs already has
		resize(
			'app/public/showcase/moodboard.jpg',
			`app/public/themes/${name}.jpg`,
		);
		continue;
	}
	const out = path.join(folder, name);
	// Made for a few links, and not for a list
	const example = name === 'profile' ? 'profile' : 'awesome-list-tools';
	build(`examples/${example}`, '-r', REPOSITORY, '-t', name, '-o', out);
	takePicture(out, `app/public/themes/${name}.jpg`, 640, 400, {
		// Its first page only has the search
		place: name === 'search' ? '#q=list' : '',
	});
	console.log(name);
}
await rm(folder, { recursive: true, force: true });
