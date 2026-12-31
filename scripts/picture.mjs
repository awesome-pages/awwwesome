import { execFileSync } from 'node:child_process';
import path from 'node:path';

const CHROME =
	process.env.CHROME ??
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const run = (command, ...args) =>
	execFileSync(command, args, { stdio: 'ignore' });

export const build = (...args) =>
	run(process.execPath, 'dist/cli.js', 'build', ...args);

/** Saves a picture of the first screen of a site, as JPEG. The place is the end
 * of its address, as "#q=photo" */
export function takePicture(
	site,
	file,
	width,
	height,
	{ screen = '1280,800', place = '' } = {},
) {
	const picture = path.join(site, 'picture.png');
	run(
		CHROME,
		'--headless=new',
		`--user-data-dir=${path.join(site, 'chrome')}`,
		'--hide-scrollbars',
		// Whatever the mode of the computer, for the themes that follow it
		'--blink-settings=preferredColorScheme=1',
		'--allow-file-access-from-files',
		'--virtual-time-budget=4000',
		`--window-size=${screen}`,
		`--screenshot=${picture}`,
		`file://${path.join(site, 'index.html')}${place}`,
	);
	run(
		'sips',
		...['-z', String(height), String(width), '-s', 'format', 'jpeg'],
		...['-s', 'formatOptions', '80', picture, '--out', file],
	);
}

/** Makes a smaller copy of a picture, as wide as the ones of the themes. */
export const resize = (from, to) => run('sips', '-Z', '640', from, '--out', to);
