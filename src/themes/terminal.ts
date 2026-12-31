import { html } from '../html';
import type { Group, Item, Site } from '../site';
import {
	count,
	description,
	empty,
	exportButton,
	flatten,
	isGrouped,
	itemAttributes,
	link,
	markerFilters,
	markerList,
	modeToggle,
	repositoryLink,
	searchField,
} from './parts';
import { word } from './suits';
import css from './terminal.css?raw';
import type { Theme } from './theme';

const row = (item: Item, site: Site) => html`<li ${itemAttributes(item, site)}>
${link(item, 'cover')}${markerList(item)}
<div class="detail" data-detail>
<p class="path">${item.sections.map(({ title }) => title).join(' / ')}</p>
<p class="name">${item.title}</p>
<p class="text">${description(item)}</p>
<p class="host">${item.host}</p>
${markerList(item)}
<a class="open" href="${item.url}" target="_blank" rel="noopener">Open link <span aria-hidden="true">↗</span></a>
</div>
</li>`;

const list = (group: Group & { depth: number }, site: Site) =>
	html`<section id="${group.id}" ${group.children.length === 0 && html`data-group`}>${isGrouped(site) && html`<h2 data-level="${'#'.repeat(group.depth + 1)}">${group.title}</h2>`}${group.items.length > 0 && html`<ul>${group.items.map((item) => row(item, site))}</ul>`}</section>`;

const TERMINAL = word(
	'terminals?|shell|bash|zsh|powershell|cli|command[- ]?line|tmux|n?vim\\d*|neovim|emacs|linux|unix|bsd|dotfiles|ric(?:es|ing)|termux|(?<!growth[ -])hacking|(?<!(?:growth|indie|for)[ -])hackers?(?![ -]news)|pentest\\w*|osint|malware|exploits?|exploitation|ctfs?|reversing|reverse engineering|red team\\w*|forensics?|sysadmin|git',
);
const COMMANDS = word('command[- ]line');

export const terminal: Theme = {
	name: 'terminal',
	description: 'A keyboard-driven list with a panel for the details',
	uses: ['long'],
	suits: [
		{
			by: 'subject',
			score: 72,
			when: ({ title, description }) =>
				TERMINAL.test(title) || COMMANDS.test(description),
			reason: 'Its visitors like the keyboard, and here it does everything',
		},
	],
	defaults: {
		color: '#f59e0b',
		font: 'jetbrains-mono',
		mode: 'dark',
		groupBy: 'none',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#faf9f6', dark: '#0d0e10' },
	css,
	render: (site) => html`<div class="window">
<header><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}${repositoryLink(site)}${modeToggle}</header>
<div class="command" data-js>
<label><span class="prompt" aria-hidden="true">&gt;</span>${searchField('filter by name or description…')}<span class="keys"><kbd>/</kbd> search <kbd>↑↓</kbd> move <kbd>enter</kbd> open</span></label>
<div class="options">${markerFilters(site)}${count(site)}${exportButton}</div>
</div>
${
	site.sections.length > 1 &&
	html`<div class="tabs" role="group" aria-label="Section" data-js><button type="button" data-section-filter value="" aria-pressed="true">All ${site.items.length}</button>${site.sections.map(
		({ id, title, count }) =>
			html`<button type="button" data-section-filter value="${id}" aria-pressed="false">${title} ${count}</button>`,
	)}</div>`
}
<div class="panes">
<main>${flatten(site.groups).map((group) => list(group, site))}${empty}</main>
<aside data-pane data-js aria-label="Selected link"></aside>
</div>
</div>`,
};
