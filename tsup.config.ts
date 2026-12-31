import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { transform } from 'esbuild';
import { defineConfig, type Options } from 'tsup';

const esbuildPlugins: Options['esbuildPlugins'] = [
	{
		// As text in a single line, the icons take a third of the space
		name: 'icons',
		setup(build) {
			build.onLoad({ filter: /icon-nodes\.json$/ }, async ({ path: file }) => {
				const icons = JSON.parse(await readFile(file, 'utf8'));
				const text = JSON.stringify(JSON.stringify(icons));
				return { contents: `export default JSON.parse(${text})`, loader: 'js' };
			});
		},
	},
	{
		// Same meaning as in Vite: the content of the file, as text
		name: 'raw',
		setup(build) {
			build.onResolve({ filter: /\?raw$/ }, (args) => ({
				// Keeps "?raw", or tsup would take the .css files for itself
				// Relative, as it is written in the files of the action
				path: path.relative('', path.resolve(args.resolveDir, args.path)),
				namespace: 'raw',
			}));
			build.onLoad({ filter: /./, namespace: 'raw' }, async (args) => {
				const file = args.path.replace(/\?raw$/, '');
				const { code } = await transform(await readFile(file, 'utf8'), {
					loader: file.endsWith('.css') ? 'css' : 'js',
					target: 'es2022',
					minify: true,
				});
				return { contents: code.trim(), loader: 'text' };
			});
		},
	},
];

export default defineConfig([
	{
		entry: ['src/index.ts', 'src/cli.ts'],
		format: ['esm'],
		dts: { entry: 'src/index.ts' },
		clean: true,
		// Node.js would ask for the type of a JSON file of another package
		noExternal: ['lucide-static'],
		esbuildPlugins,
	},
	{
		// What the GitHub Action runs, without installing anything
		entry: { index: 'src/cli.ts' },
		outDir: 'action',
		format: ['esm'],
		target: 'node20',
		noExternal: [/./],
		splitting: false,
		// Some of the packages inside still ask for "require". The name is
		// one that none of them uses, as they are all in the same file
		banner: {
			js: "import { createRequire as requireFrom } from 'node:module';const require = requireFrom(import.meta.url);",
		},
		esbuildPlugins,
	},
]);
