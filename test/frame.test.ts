import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { readMode, withView } from '../app/src/frame';

const PAGE = '<!doctype html><html lang="en" data-mode="light"><body></body>';
const attributes = (html: string) => ({
	...new JSDOM(html).window.document.documentElement.dataset,
});

describe('preview', () => {
	it('keeps the mode chosen with the button of the site', () => {
		expect(attributes(withView(PAGE, { mode: 'dark' }))).toEqual({
			mode: 'dark',
		});
	});

	it('shows a season without changing the mode', () => {
		expect(attributes(withView(PAGE, { season: 'halloween' }))).toEqual({
			season: 'halloween',
			mode: 'light',
		});
	});

	it('is the page itself when nothing was chosen', () => {
		expect(withView(PAGE, {})).toBe(PAGE);
	});

	it.each([
		[{ previewMode: 'dark' }, 'dark'],
		[{ previewMode: 'light' }, 'light'],
		[{ previewMode: '"><script>' }, undefined],
		[{}, undefined],
		[null, undefined],
		['dark', undefined],
	])('reads the message %j as %s', (message, mode) => {
		expect(readMode(message)).toBe(mode);
	});
});
