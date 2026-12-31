/** Color math for a color chosen by the owner to stay readable in any theme. */

type Triple = [number, number, number];

const toRgb = (hex: string): Triple => {
	const digits = hex.slice(1);
	const full =
		digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits;
	const value = Number.parseInt(full, 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const toHex = (rgb: number[]) =>
	`#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

const toLinear = (channel: number) => {
	const c = channel / 255;
	return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

function luminance(hex: string): number {
	const [r, g, b] = toRgb(hex).map(toLinear) as Triple;
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio of WCAG, from 1 to 21. */
export function contrast(a: string, b: string): number {
	const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
		number,
		number,
	];
	return (light + 0.05) / (dark + 0.05);
}

/** Black or white, whichever reads better over the color. */
export const textOn = (background: string) =>
	contrast('#ffffff', background) >= contrast('#111111', background)
		? '#ffffff'
		: '#111111';

/** The color itself, or the closest shade of it that is readable as text. */
export function readable(color: string, background: string, ratio = 4.5) {
	const target = textOn(background) === '#ffffff' ? 255 : 0;
	const rgb = toRgb(color);
	for (let step = 0; step < 20; step++) {
		const shade = toHex(rgb.map((c) => c + ((target - c) * step) / 20));
		if (contrast(shade, background) >= ratio) return shade;
	}
	return textOn(background);
}

/** Lightness from 0 to 1, chroma, and hue in degrees. */
export type Oklch = [lightness: number, chroma: number, hue: number];
const fromLinear = (c: number) =>
	255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** Lightness and the two axes of OKLab, where distances look like what they are. */
export function toOklab(hex: string): Triple {
	const [r, g, b] = toRgb(hex).map(toLinear) as Triple;
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	];
}

export function hueOf(hex: string): number {
	const [, a, b] = toOklab(hex);
	return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
}

const oklchToLinear = ([lightness, chroma, hue]: Oklch): Triple => {
	const angle = (hue * Math.PI) / 180;
	const [a, b] = [chroma * Math.cos(angle), chroma * Math.sin(angle)];
	const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	];
};

/** The same color with the chroma that sRGB can show. */
export function fitToSrgb([lightness, chroma, hue]: Oklch): Oklch {
	let c = chroma;
	const isOutside = (channel: number) => channel < -0.0005 || channel > 1.0005;
	while (c > 0 && oklchToLinear([lightness, c, hue]).some(isOutside)) {
		c = Math.max(0, c - 0.004);
	}
	return [lightness, c, hue];
}

export const fromOklch = (color: Oklch): string =>
	toHex(
		oklchToLinear(fitToSrgb(color)).map((channel) =>
			fromLinear(Math.min(1, Math.max(0, channel))),
		),
	);
