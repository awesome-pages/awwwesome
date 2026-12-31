import { copyFile, cp, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { FONT_NAMES, fontFiles } from '../src/fonts.ts';

/** The fonts of every theme, at the address where the preview looks for them */
function themeFonts(): Plugin {
	const files = FONT_NAMES.flatMap(fontFiles);
	const locate = (module: string) => fileURLToPath(import.meta.resolve(module));
	let out = '';
	return {
		name: 'theme-fonts',
		configResolved(config) {
			out = path.resolve(config.root, config.build.outDir);
		},
		configureServer(server) {
			server.middlewares.use(async (request, response, next) => {
				const file = files.find((f) => request.url?.endsWith(`/${f.path}`));
				if (!file) return next();
				// The preview is sandboxed, so for the browser it is another origin
				response.setHeader('Access-Control-Allow-Origin', '*');
				response.setHeader('Content-Type', 'font/woff2');
				response.end(await readFile(locate(file.module)));
			});
		},
		async writeBundle() {
			await mkdir(path.join(out, 'fonts'), { recursive: true });
			for (const file of files) {
				await copyFile(locate(file.module), path.join(out, file.path));
			}
		},
	};
}

/** The drawings of the "dex" theme, for the preview as well */
function creatures(): Plugin {
	const folder = fileURLToPath(new URL('../assets/creatures', import.meta.url));
	let out = '';
	return {
		name: 'creatures',
		configResolved(config) {
			out = path.resolve(config.root, config.build.outDir);
		},
		configureServer(server) {
			server.middlewares.use(async (request, response, next) => {
				const name = request.url?.match(/\/creatures\/([\w-]+\.png)$/)?.[1];
				if (!name) return next();
				const file = await readFile(path.join(folder, name)).catch(() => null);
				if (!file) return next();
				response.setHeader('Content-Type', 'image/png');
				response.end(file);
			});
		},
		async writeBundle() {
			await cp(folder, path.join(out, 'creatures'), { recursive: true });
		},
	};
}

export default defineConfig({
	base: './',
	plugins: [react(), themeFonts(), creatures()],
	build: {
		outDir: '../dist-app',
		emptyOutDir: true,
		// Not "assets": browsers may have kept wrong answers from that folder
		assetsDir: 'static',
	},
	server: { port: 5301, host: '127.0.0.1', strictPort: true },
	preview: {
		port: 5302,
		host: '127.0.0.1',
		headers: { 'Access-Control-Allow-Origin': '*' },
	},
});
