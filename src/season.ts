import script from './client/season.js?raw';
import { readable, textOn } from './color';
import { type Html, html, raw } from './html';
import css from './season.css?raw';
import type { Theme } from './themes/theme';

/** Color that takes the place of the chosen one during each season. */
const COLORS = { halloween: '#ea580c', christmas: '#15803d' };
export const SEASONS = Object.keys(COLORS) as (keyof typeof COLORS)[];

/** The variables of a color, readable over the surfaces of the theme. */
export const colorVariables = (color: string, { surfaces }: Theme) => [
	`--accent:${color}`,
	`--on-accent:${textOn(color)}`,
	`--accent-ink:light-dark(${readable(color, surfaces.light)},${readable(color, surfaces.dark)})`,
];

const point = (radius: number, step: number) => {
	const angle = (step * Math.PI) / 8;
	return [Math.cos(angle) * radius, Math.sin(angle) * radius];
};
const text = (values: number[]) =>
	values.map((value) => value.toFixed(1)).join(' ');

/** A web in the corner: threads from the corner and arcs that sag to it. */
const web = [0, 1, 2, 3, 4]
	.map((step) => `M0 0L${text(point(150, step))}`)
	.concat(
		[38, 70, 104, 138].flatMap((radius) =>
			[0, 1, 2, 3].map(
				(step) =>
					`M${text(point(radius, step))}Q${text(point(radius * 0.84, step + 0.5))} ${text(point(radius, step + 1))}`,
			),
		),
	)
	.join('');

const BAT =
	'M20 5l2-3 1 3c3-3 8-4 16-3-4 2-6 5-6 8-3-2-6-1-8 1l-5 5-5-5c-2-2-5-3-8-1 0-3-2-6-6-8 8-1 13 0 16 3l1-3z';

const pumpkin = raw(
	'<path d="M46 14c0-6 3-10 8-11l3 5c-3 1-4 3-4 7z" fill="#4d7c0f"/><g fill="#ea580c" stroke="#9a3412" stroke-width="1.5"><ellipse cx="24" cy="45" rx="20" ry="30"/><ellipse cx="76" cy="45" rx="20" ry="30"/><ellipse cx="37" cy="45" rx="20" ry="32"/><ellipse cx="63" cy="45" rx="20" ry="32"/><ellipse cx="50" cy="45" rx="17" ry="33"/></g><path d="M26 40l9-13 9 13zM56 40l9-13 9 13zM20 50l10 5 6-4 7 7 7-6 7 6 7-7 6 4 10-5c-4 14-16 21-30 21s-26-7-30-21z" fill="#1c0a00"/>',
);

const halloween = html`<div data-of="halloween">
<svg class="season-web" viewBox="0 0 150 150"><path d="${web}" fill="none" stroke="currentColor"/></svg>
<svg class="season-spider" viewBox="0 0 40 130"><path d="M20 0v98M17 104l-9-6-5 5M17 107l-11-1-4 6M17 111l-9 4-2 8M23 104l9-6 5 5M23 107l11-1 4 6M23 111l9 4 2 8" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="20" cy="101" r="4" fill="currentColor"/><ellipse cx="20" cy="110" rx="6" ry="8" fill="#ea580c" stroke="currentColor" stroke-width="1.4"/></svg>
<svg class="season-bats" viewBox="0 0 260 44">${[
	[0, 14, 0.9],
	[58, 2, 0.7],
	[108, 16, 1],
	[166, 0, 0.75],
	[214, 14, 0.9],
].map(
	([x, y, scale], index) =>
		html`<path d="${BAT}" transform="translate(${x ?? 0} ${y ?? 0}) scale(${scale ?? 1})" fill="${index % 2 ? '#ea580c' : 'currentColor'}"/>`,
)}</svg>
<div class="season-end"><svg class="season-pumpkin" viewBox="0 0 100 80">${pumpkin}</svg><svg class="season-pumpkin" viewBox="0 0 100 80">${pumpkin}</svg></div>
</div>`;

const christmas = html`<div data-of="christmas">
<div class="season-lights"></div>
<div class="season-snow"><i></i></div>
<div class="season-end"><svg class="season-tree" viewBox="0 0 100 130"><path d="M44 108h12v18H44z" fill="#78350f"/><path d="M50 14l24 34H62l20 30H68l22 32H10l22-32H18l20-30H26z" fill="#15803d"/><path d="M50 14l24 34q-12 5-24 0t-24 0zM38 48h24l6 9q-9 4-18 0t-18 0zM32 78h36l6 9q-12 4-24 0t-24 0z" fill="#f8fafc"/><path d="M50 2l3.5 8 8.5.7-6.5 5.6 2 8.4L50 20l-7.5 4.7 2-8.4L38 10.7l8.5-.7z" fill="#facc15"/><g fill="#dc2626"><circle cx="40" cy="68" r="3.5"/><circle cx="66" cy="98" r="4"/></g><g fill="#facc15"><circle cx="58" cy="71" r="3.5"/><circle cx="32" cy="101" r="4"/></g><circle cx="49" cy="96" r="4" fill="#60a5fa"/></svg></div>
<svg class="season-ground" viewBox="0 0 1200 30" preserveAspectRatio="none"><path d="M0 30V16Q100 2 220 13T470 12T700 15T930 9T1200 15V30z" fill="#f8fafc" stroke="#cbd5e1" vector-effect="non-scaling-stroke"/></svg>
</div>`;

/** Runs before the page is drawn, to know which season it is. */
export const seasonScript = script;

export const seasonCss = (theme: Theme) =>
	css +
	SEASONS.map(
		(season) =>
			`:root[data-season=${season}]{${colorVariables(COLORS[season], theme).join(';')}}`,
	).join('');

/** Only drawings: nothing here can be read, focused or clicked. */
export const seasonLayer: Html = html`<div class="season" aria-hidden="true">${halloween}${christmas}</div>`;
