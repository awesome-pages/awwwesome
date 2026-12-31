import { raw } from '../html';

/** Roof, dark roof, wall, door, window and outline, colored by dex.css */
const PARTS = 'rRwdyk';

const HOUSES = [
	[
		'.......kk.......',
		'......krrk......',
		'.....krrrrk.....',
		'....krrrrrrk....',
		'...krrrrrrrrk...',
		'..krrrrrrrrrrk..',
		'.kRRRRRRRRRRRRk.',
		'.kkkkkkkkkkkkkk.',
		'..kwwwwwwwwwwk..',
		'..kwyywddwyywk..',
		'..kwyywddwyywk..',
		'..kwwwwddwwwwk..',
		'..kwwwwddwwwwk..',
		'..kkkkkkkkkkkk..',
	],
	[
		'................',
		'..kkkkkkkkkkkk..',
		'.krrrrrrrrrrrrk.',
		'.krrrrrrrrrrrrk.',
		'.kRRRRRRRRRRRRk.',
		'.kkkkkkkkkkkkkk.',
		'..kwwwwwwwwwwk..',
		'..krrwwrrwwrrk..',
		'..kwwwwwwwwwwk..',
		'..kyyyywwddwwk..',
		'..kyyyywwddwwk..',
		'..kyyyywwddwwk..',
		'..kwwwwwwddwwk..',
		'..kkkkkkkkkkkk..',
	],
	[
		'.......kk.......',
		'......krrk......',
		'.....krrrrk.....',
		'....kRRRRRRk....',
		'....kkkkkkkk....',
		'....kwwwwwwk....',
		'....kwyyyywk....',
		'....kwyyyywk....',
		'....kwwwwwwk....',
		'..kkkrrrrrrkkk..',
		'..kwwwwddwwwwk..',
		'..kwyywddwyywk..',
		'..kwwwwddwwwwk..',
		'..kkkkkkkkkkkk..',
	],
];

/** The houses, drawn once in the page and used by each section */
export const houses = raw(
	`<svg hidden>${HOUSES.map(
		(rows, index) =>
			`<symbol id="house-${index}" viewBox="0 0 16 14">${rows
				.flatMap((row, y) =>
					[...row.matchAll(/([a-z])\1*/gi)].map(
						({ 0: run, index: x }) =>
							`<rect class="h${PARTS.indexOf(run[0] ?? '')}" x="${x}" y="${y}" width="${run.length}" height="1"/>`,
					),
				)
				.join('')}</symbol>`,
	).join('')}</svg>`,
);

export const house = (index: number) =>
	raw(
		`<svg class="house" shape-rendering="crispEdges"><use href="#house-${index % HOUSES.length}"/></svg>`,
	);
