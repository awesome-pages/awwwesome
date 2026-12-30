import { describe, expect, it } from 'vitest';
import { readConfig } from '../src/config';
import { renderSite } from '../src/render';

const LIST = `# My list

A list of <b>things</b>

## Tools
### Editors
- [Zed](https://zed.dev) - Fast **editor** & more. 🔓
- [Ace](https://ace.dev) - Uses [Node](https://node.dev). 🔓 💰
## Reading
- [Blog](https://blog.dev) - Café stories.
`;
const SOURCE = 'github:owner/list@HEAD:README.md';
const MARKERS = 'read:\n  markers: { "🔓": Open source, "💰": Paid }\n';
const THEME = 'theme:\n  file: theme.html\n';

const draw = async (template: string, yaml = THEME, list = LIST) => {
	const config = readConfig(yaml);
	const address = 'https://owner.github.io/list/';
	return renderSite(list, config, SOURCE, '', address, template);
};

describe('a theme that the owner of the list wrote', () => {
	it('should draw the whole page with the data of the list', async () => {
		const { html, links, fonts } = await draw(
			`<h1>{{ site.title }}</h1>
{% for item in site.items %}<a href="{{ item.url }}">{{ item.title }}</a> {{ item.host }} {{ item.descriptionHtml | raw }}
{% endfor %}`,
		);

		expect(html).toBe(`<h1>My list</h1>
<a href="https://zed.dev">Zed</a> zed.dev <p>Fast <strong>editor</strong> &#x26; more.</p>
<a href="https://ace.dev">Ace</a> ace.dev <p>Uses <a href="https://node.dev">Node</a>.</p>
<a href="https://blog.dev">Blog</a> blog.dev <p>Café stories.</p>
`);
		expect(links).toBe(3);
		expect(fonts).toEqual([]);
	});

	it('should never turn the text of the list into markup', async () => {
		const { html } = await draw(
			'{{ site.title }} {{ site.items[0].descriptionHtml }}',
			'title: "<script>alert(1)</script>"\ntheme: { file: theme.html }',
		);

		expect(html).not.toMatch(/<script|<p>/);
		expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
	});

	it('should reach the sections of every level', async () => {
		const { html } = await draw(
			'{% assign groups = site.groups | flatten %}{% for group in groups %}{{ group.depth }} {{ group.title }} {{ group.count }} {{ group.items.size }}\n{% endfor %}',
		);

		expect(html).toBe('0 Tools 2 0\n1 Editors 2 2\n0 Reading 1 1\n');
	});

	it('should write what search engines read', async () => {
		const { html } = await draw('<head>{% seo %}</head>');

		expect(html).toContain('<head><title>My list</title>');
		expect(html).toContain(
			'<link rel="canonical" href="https://owner.github.io/list/">',
		);
		expect(html).toContain('<script type="application/ld+json">');
	});

	// Templates of other people read these fields: new ones are welcome, and
	// one that changes or disappears breaks their sites
	it('should keep the data of version 1', async () => {
		const { html } = await draw('{{ site | json | raw }}', MARKERS + THEME);
		const site = JSON.parse(html);
		const tools = { id: 'tools', title: 'Tools', index: 0 };
		const editors = { id: 'editors', title: 'Editors', index: 0 };
		const ace = {
			id: 'ace',
			title: 'Ace',
			url: 'https://ace.dev',
			host: 'ace.dev',
			descriptionHtml: '<p>Uses <a href="https://node.dev">Node</a>.</p>',
			markers: [
				{ symbol: '🔓', label: 'Open source' },
				{ symbol: '💰', label: 'Paid' },
			],
			links: [{ title: 'Node', url: 'https://node.dev' }],
			sections: [tools, editors],
		};
		const sections = [
			{
				id: 'tools',
				title: 'Tools',
				items: [],
				count: 2,
				children: [
					{
						id: 'editors',
						title: 'Editors',
						items: [{ id: 'zed' }, ace],
						children: [],
						count: 2,
					},
				],
			},
			{ id: 'reading', title: 'Reading', items: [{ id: 'blog' }], count: 1 },
		];

		expect(site).toMatchObject({
			title: 'My list',
			description: 'A list of things',
			language: 'en',
			repository: 'owner/list',
			items: [{ id: 'zed' }, ace, { id: 'blog', markers: [], links: [] }],
			sections,
			groups: sections,
			markers: ace.markers,
		});
	});

	it('should give the settings as they were written', async () => {
		const yaml =
			'theme: { name: guide, file: theme.html, accent: "#f00", columns: 3 }';
		const { html } = await draw('{{ settings | json | raw }}', yaml);

		expect(JSON.parse(html)).toEqual({
			file: 'theme.html',
			accent: '#f00',
			columns: 3,
			groupBy: 'section',
			sortBy: 'original',
		});
	});

	it('should group and sort like any other theme', async () => {
		const { html } = await draw(
			'{% for group in site.groups %}{{ group.title }}: {{ group.items | map: "title" | join: ", " }}{% endfor %}',
			'theme: { file: theme.html, groupBy: none, sortBy: name }',
		);

		expect(html).toBe('All links: Ace, Blog, Zed');
	});

	it.each([
		['{{ site.title | shout }}', 'undefined filter: shout, line:1'],
		['<h1>\n{% shout %}', 'tag "shout" not found, line:2'],
		['{% for item in site.items %}', 'not closed'],
		['{% include "other.html" %}', 'other.html'],
		['{% render "other.html" %}', 'other.html'],
	])('should explain what is wrong in %j', async (template, message) => {
		const problem = await draw(template).catch((error: Error) => error.message);

		expect(problem).toMatch(/^theme\.file: /);
		expect(problem).toContain(message);
	});
});

describe('configuration of a template', () => {
	it('should name the theme after its file', () => {
		expect(readConfig(THEME).theme).toEqual({
			name: 'theme.html',
			file: 'theme.html',
		});
	});

	it.each([
		['theme: { file: 3 }', 'theme.file'],
		['theme: { file: "" }', 'theme.file'],
		['theme: { file: theme.html, groupBy: color }', 'theme.groupBy'],
	])('should explain what is wrong in %j', (yaml, message) => {
		expect(() => readConfig(yaml)).toThrow(message);
	});

	it('should give way to a theme that was asked for', () => {
		const yaml =
			'theme: { file: theme.html, color: "#123456", accent: red, sortBy: name }';
		const { theme, settings } = readConfig(yaml, 'poster');

		expect(theme.name).toBe('poster');
		expect(settings).toMatchObject({ color: '#123456', sortBy: 'name' });
		expect(settings).not.toHaveProperty('accent');
		expect(settings).not.toHaveProperty('file');
	});
});
