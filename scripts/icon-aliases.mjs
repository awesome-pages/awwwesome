// Finds the former names of the icons, which people still write. Lucide has a
// drawing for each of them, but not a list. After a new version of it, run:
// node scripts/icon-aliases.mjs
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const locate = (file) =>
	fileURLToPath(import.meta.resolve(`lucide-static/${file}`));
const current = JSON.parse(await readFile(locate('icon-nodes.json'), 'utf8'));
const folder = locate('icons');

const former = [];
const names = new Map();
for (const file of (await readdir(folder)).sort()) {
	const name = path.basename(file, '.svg');
	const svg = await readFile(path.join(folder, file), 'utf8');
	const shapes = svg.slice(svg.indexOf('>', svg.indexOf('<svg')));
	if (Object.hasOwn(current, name)) names.set(shapes, name);
	else former.push([name, shapes]);
}
const aliases = former.map(([name, shapes]) => [name, names.get(shapes)]);
const lost = aliases.filter(([, name]) => !name);
if (lost.length > 0) throw new Error(`Without a current name: ${lost}`);
await writeFile(
	'src/icon-aliases.json',
	`${JSON.stringify(Object.fromEntries(aliases), null, '\t')}\n`,
);
console.log(`${aliases.length} former names`);
