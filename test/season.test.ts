import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readConfig, renderSite, themes } from '../src';
import script from '../src/client/season.js?raw';
import { writeConfig } from '../src/write';

const LIST =
	'# Awesome Test\n\n## Tools\n\n- [One](https://one.test) - First.\n';
const render = async (yaml: string) =>
	(await renderSite(LIST, readConfig(yaml), 'github:a/b@HEAD:README.md')).html;

describe('decorations', () => {
	it('are off by default and leave nothing in the page', async () => {
		expect(await render('')).not.toContain('season');
	});

	it.each(themes.map(({ name }) => name))(
		'go over the %s theme without being read or clicked',
		async (name) => {
			const page = await render(
				`theme:\n  name: ${name}\n  decorations: true\n`,
			);
			const { document } = new JSDOM(page).window;
			const layer = document.querySelector('.season');
			expect(layer?.getAttribute('aria-hidden')).toBe('true');
			expect(layer?.querySelectorAll('a, button, input')).toHaveLength(0);
			expect(layer?.querySelectorAll('[data-of]')).toHaveLength(2);
		},
	);

	it('are written to the file only when they are on', () => {
		const write = (decorations: boolean) =>
			writeConfig({ theme: 'classic', settings: { decorations } });
		expect(write(true)).toContain('decorations: true');
		expect(write(false)).not.toContain('decorations');
	});
});

describe('season of the visitor', () => {
	afterEach(() => vi.useRealTimers());

	const seasonOn = (date: string, chosen?: string) => {
		vi.useFakeTimers({ now: new Date(`${date}T12:00:00`) });
		const dataset: Record<string, string> = chosen ? { season: chosen } : {};
		new Function('document', script)({ documentElement: { dataset } });
		return dataset.season;
	};

	it.each([
		['2026-09-30', undefined],
		['2026-10-01', 'halloween'],
		['2026-10-31', 'halloween'],
		['2026-11-01', undefined],
		['2026-11-30', undefined],
		['2026-12-01', 'christmas'],
		['2027-01-06', 'christmas'],
		['2027-01-07', undefined],
	])('on %s is %s', (date, season) => {
		expect(seasonOn(date)).toBe(season);
	});

	it('gives way to the one chosen in the configurator', () => {
		expect(seasonOn('2026-12-25', 'halloween')).toBe('halloween');
	});
});
