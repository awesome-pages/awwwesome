import { describe, expect, it } from 'vitest';
import { readAddress } from '../app/src/address';
import { EXAMPLES } from '../app/src/examples';
import { readTarget, routeTo } from '../app/src/route';

describe('address of a list in the configurator', () => {
	it('carries the theme', () => {
		const target = { address: 'sirredbeard/awesome-wsl', theme: 'desktop' };
		expect(routeTo(target)).toBe(
			'configure/sirredbeard/awesome-wsl?theme=desktop',
		);
		expect(readTarget(routeTo(target))).toEqual(target);
	});

	it.each(['configure/a/b', 'configure/a/b?theme=', 'configure/a/b?theme=no'])(
		'has no theme in %s',
		(route) => expect(readTarget(route)).toEqual({ address: 'a/b' }),
	);

	it.each(['', 'showcase', 'import', 'configure', 'configure/'])(
		'is not "%s"',
		(route) => expect(readTarget(route)).toBeUndefined(),
	);

	it('keeps every kind of list whole', () => {
		for (const input of [
			'https://github.com/a/b/tree/main/docs',
			'https://github.com/a/b/blob/main/docs/list.md',
			'https://example.com/list.md',
		]) {
			const address = readAddress(input).id;
			const route = routeTo({ address, theme: 'comic' });
			expect(readTarget(route)).toEqual({ address, theme: 'comic' });
		}
	});

	it('is the same that the showcase uses for its lists', () => {
		for (const { repository } of EXAMPLES) {
			expect(readAddress(repository).id).toBe(repository);
		}
	});
});
