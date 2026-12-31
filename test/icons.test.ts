import { readdirSync } from 'node:fs';
import tags from 'lucide-static/tags.json';
import { describe, expect, it } from 'vitest';
import { searchIcons } from '../app/src/SectionIcons';
import { COMMON_ICONS, hasIcon, loadIcons, suggestIcon } from '../src/icons';

describe('icons', () => {
	it('should have every name of the library, even the former ones', async () => {
		const icons = await loadIcons();
		const names = readdirSync('node_modules/lucide-static/icons').map((file) =>
			file.replace('.svg', ''),
		);

		expect(names.filter((name) => !hasIcon(icons, name))).toEqual([]);
		expect(icons.music).toEqual(icons['eighth-notes']);
		expect(COMMON_ICONS.filter((name) => !(name in tags))).toEqual([]);
	});

	it.each([
		['Colors', 'palette'],
		['🎨 Color palettes', 'palette'],
		['Web Development Utilities', 'globe'],
		['Libraries', 'package'],
		['CSS to copy', 'braces'],
		['Constructor', undefined],
		['Zzz', undefined],
	])('should suggest for %s the icon %s', (title, icon) => {
		expect(suggestIcon(title)).toBe(icon);
	});

	it('should find icons by their name and by what they mean', async () => {
		const search = async (text: string) =>
			searchIcons(text, await loadIcons(), tags);

		expect(await search('')).toEqual(COMMON_ICONS);
		expect((await search('palette'))[0]).toBe('palette');
		expect(await search('colours')).toContain('palette');
		expect(await search('music')).not.toContain('music');
		expect(await search('nothing like this')).toEqual([]);
	});
});
