import { fitToSrgb, fromOklch, hueOf, type Oklch, toOklab } from './color';
import wadaColors from './wada-colors.json';

export interface Sample {
	color: string;
	/** Only for colors that somebody named */
	name?: string;
}

/** Two rows of samples. After them, the tones start again */
const TONES = 8;
const LIGHTEST = 0.9;
const DARKEST = 0.36;
const CHROMA = 0.17;

const WADA = Object.entries(wadaColors).map(([name, color]) => ({
	name,
	color,
	lab: toOklab(color),
}));

/**
 * The middle of a scale, close to where its hue is the most vivid: a yellow is
 * light and a blue is dark. In the same lightness, the yellow would be olive.
 */
function middleOf(hue: number): number {
	let vivid: Oklch = [0, 0, hue];
	for (let lightness = 0.45; lightness < 0.9; lightness += 0.05) {
		const color = fitToSrgb([lightness, 0.4, hue]);
		if (color[1] > vivid[1]) vivid = color;
	}
	return (vivid[0] + 0.62) / 2;
}

/** The lightness of each tone. A scale with a few of them is a short one. */
function lightnesses(tones: number, middle: number): number[] {
	const range = Math.min(LIGHTEST - DARKEST, 0.14 * (tones - 1));
	const top = Math.min(LIGHTEST, Math.max(DARKEST + range, middle + range / 2));
	return Array.from(
		{ length: tones },
		(_, index) => top - (range * index) / Math.max(1, tones - 1),
	);
}

/**
 * One hue for each scale, all of them equally apart from the first one, and in
 * each scale one tone for each sample, from light to dark.
 */
function targets(sizes: number[], color: string): Oklch[][] {
	const first = hueOf(color);
	return sizes.map((size, scale) => {
		const hue = (first + (scale * 360) / sizes.length) % 360;
		const middle = middleOf(hue);
		const tonesOf: Oklch[] = [];
		for (let start = 0; start < size; start += TONES) {
			const tones = Math.min(TONES, size - start);
			for (const lightness of lightnesses(tones, middle)) {
				tonesOf.push([lightness, CHROMA, hue]);
			}
		}
		return tonesOf;
	});
}

export const calculatedPalette = (sizes: number[], color: string): Sample[][] =>
	targets(sizes, color).map((scale) =>
		scale.map((target) => ({ color: fromOklch(target) })),
	);

/**
 * The closest color of the dictionary to each calculated one. None is used
 * twice, unless the list is longer than the dictionary: then only the tones
 * that are together are different, so that each scale keeps its hue.
 */
export function wadaPalette(sizes: number[], color: string): Sample[][] {
	const isLong = sizes.reduce((sum, size) => sum + size, 0) > WADA.length;
	const shared = [...WADA];
	const take = (target: Oklch, free: typeof WADA) => {
		const [l, a, b] = toOklab(fromOklch(target));
		// A wrong hue is more noticeable in a scale than a wrong lightness
		const distance = ({ lab }: (typeof WADA)[number]) =>
			(lab[0] - l) ** 2 + 3 * ((lab[1] - a) ** 2 + (lab[2] - b) ** 2);
		const closest = free.reduce((best, one) =>
			distance(one) < distance(best) ? one : best,
		);
		free.splice(free.indexOf(closest), 1);
		return closest;
	};

	const scales = targets(sizes, color);
	const chosen = scales.map((): typeof WADA => []);
	const own = scales.map((): typeof WADA => []);
	// One for each scale at a time, so that the last ones also have good colors
	for (let index = 0; index < Math.max(0, ...sizes); index++) {
		scales.forEach((scale, place) => {
			const target = scale[index];
			if (!target) return;
			if (index % TONES === 0) own[place] = [...WADA];
			const free = isLong ? own[place] : shared;
			if (free) chosen[place]?.push(take(target, free));
		});
	}
	return chosen.map((scale) => {
		const samples: Sample[] = [];
		for (let start = 0; start < scale.length; start += TONES) {
			const tones = scale.slice(start, start + TONES);
			tones.sort((a, b) => b.lab[0] - a.lab[0]);
			samples.push(...tones.map(({ name, color }) => ({ name, color })));
		}
		return samples;
	});
}

/** The one that stands for its scale where there is room for a single color. */
export const mostVivid = (scale: Sample[]): Sample | undefined => {
	const chroma = ({ color }: Sample) => Math.hypot(...toOklab(color).slice(1));
	return scale.slice(0, TONES).sort((a, b) => chroma(b) - chroma(a))[0];
};
