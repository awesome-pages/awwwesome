interface Font {
	stack: string;
	/** Package and file names, up to the script: "-latin", "-latin-ext" */
	files?: { package: string; prefix: string; suffix: string };
	descriptors?: string;
}

const SANS = 'system-ui, sans-serif';

export const FONTS = {
	system: { stack: SANS },
	serif: { stack: "'Times New Roman', Times, serif" },
	tahoma: { stack: 'Tahoma, Verdana, Geneva, sans-serif' },
	inter: {
		stack: `'Inter', ${SANS}`,
		files: {
			package: '@fontsource-variable/inter',
			prefix: 'inter',
			suffix: 'wght-normal',
		},
		descriptors: 'font-weight:100 900',
	},
	'plus-jakarta-sans': {
		stack: `'Plus Jakarta Sans', ${SANS}`,
		files: {
			package: '@fontsource-variable/plus-jakarta-sans',
			prefix: 'plus-jakarta-sans',
			suffix: 'wght-normal',
		},
		descriptors: 'font-weight:200 800',
	},
	nunito: {
		stack: `'Nunito', ${SANS}`,
		files: {
			package: '@fontsource-variable/nunito',
			prefix: 'nunito',
			suffix: 'wght-normal',
		},
		descriptors: 'font-weight:200 1000',
	},
	'jetbrains-mono': {
		stack: "'JetBrains Mono', ui-monospace, monospace",
		files: {
			package: '@fontsource-variable/jetbrains-mono',
			prefix: 'jetbrains-mono',
			suffix: 'wght-normal',
		},
		descriptors: 'font-weight:100 800',
	},
	archivo: {
		stack: `'Archivo', ${SANS}`,
		files: {
			package: '@fontsource-variable/archivo',
			prefix: 'archivo',
			suffix: 'standard-normal',
		},
		descriptors: 'font-weight:100 900;font-stretch:62% 125%',
	},
	'press-start-2p': {
		stack: "'Press Start 2P', ui-monospace, monospace",
		files: {
			package: '@fontsource/press-start-2p',
			prefix: 'press-start-2p',
			suffix: '400-normal',
		},
		descriptors: 'font-weight:400',
	},
	'playfair-display': {
		stack: "'Playfair Display', Georgia, serif",
		files: {
			package: '@fontsource-variable/playfair-display',
			prefix: 'playfair-display',
			suffix: 'wght-normal',
		},
		descriptors: 'font-weight:400 900',
	},
	bangers: {
		stack: `'Bangers', Impact, ${SANS}`,
		files: {
			package: '@fontsource/bangers',
			prefix: 'bangers',
			suffix: '400-normal',
		},
		descriptors: 'font-weight:400',
	},
} satisfies Record<string, Font>;

export type FontName = keyof typeof FONTS;
export const FONT_NAMES = Object.keys(FONTS) as [FontName, ...FontName[]];

/** Same ranges as Google Fonts: the second file is only fetched when needed */
const SCRIPTS = {
	latin:
		'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
	'latin-ext':
		'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
};

export interface FontFile {
	/** Where it is served, relative to the page */
	path: string;
	/** Where to find it among the installed packages */
	module: string;
	range: string;
}

export function fontFiles(name: FontName): FontFile[] {
	const { files }: Font = FONTS[name];
	if (!files) return [];
	return Object.entries(SCRIPTS).map(([script, range]) => {
		const file = `${files.prefix}-${script}-${files.suffix}.woff2`;
		return {
			path: `fonts/${file}`,
			module: `${files.package}/files/${file}`,
			range,
		};
	});
}

export function fontFaces(name: FontName, base = ''): string {
	const { stack, descriptors }: Font = FONTS[name];
	const family = stack.split(',')[0];
	return fontFiles(name)
		.map(
			({ path, range }) =>
				`@font-face{font-family:${family};src:url(${base}${path}) format('woff2');${descriptors};font-display:swap;unicode-range:${range}}`,
		)
		.join('');
}
