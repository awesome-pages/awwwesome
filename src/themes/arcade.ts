import { html } from '../html';
import type { Group, Item, Site } from '../site';
import css from './arcade.css?raw';
import {
	count,
	description,
	empty,
	exportButton,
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
import type { Theme } from './theme';

const level = (index: number) => `LVL ${index + 1}`;

const row = (item: Item, site: Site) =>
	html`<li ${itemAttributes(item, site)}><div>${link(item, 'cover')}<p class="text">${description(item)}</p><p class="host">${item.host}</p></div>${markerList(item)}</li>`;

const list = (group: Group, site: Site): ReturnType<typeof html> =>
	html`${
		group.items.length > 0 &&
		html`<ul class="links">${group.items.map((item) => row(item, site))}</ul>`
	}${group.children.map(
		(child) =>
			html`<section id="${child.id}" data-group><h3>${child.title}</h3>${list(child, site)}</section>`,
	)}`;

const GAMES = word(
	'games?|gaming|gamedev|gameboy|gba|minecraft|roblox|pok[eé]mon|nintendo|playstation|xbox|steam|emulators?|emulation|roguelikes?|level design|godot|unity3?d?|privateservers?|chess',
);

export const arcade: Theme = {
	name: 'arcade',
	description: 'An 8-bit game where each section is a level',
	uses: ['fun'],
	suits: [
		{
			by: 'subject',
			score: 84,
			when: ({ title }) => GAMES.test(title),
			reason: 'It is about games, and each section becomes a level of one',
		},
	],
	defaults: {
		color: '#ffd60a',
		font: 'jetbrains-mono',
		mode: 'dark',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#ffffff', dark: '#161622' },
	display: 'press-start-2p',
	css,
	// "levels" are drawn by the styles, so that titles stay clean for readers
	render: (site) => html`<div class="screen" data-cursor>
<header>
<div class="title"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="tools">${repositoryLink(site)}${exportButton}${modeToggle}</div>
</header>
<div class="tools finder" data-js>${searchField('Search…')}${count(site)}${markerFilters(site)}</div>
<div class="stage">
${
	isGrouped(site) &&
	html`<nav aria-label="Sections"><p class="heading">Select level</p><ul>${site.groups.map(
		(group, index) =>
			html`<li><a href="#${group.id}" data-open data-level="${level(index)}"><span>${group.title}</span> <span class="number" data-open-count>${group.count}</span></a></li>`,
	)}</ul></nav>`
}
<main>
${site.groups.map(
	(group, index) =>
		html`<section id="${group.id}" data-group data-sheet>${isGrouped(site) && html`<h2 data-level="${level(index)}: ">${group.title}</h2>`}${list(group, site)}</section>`,
)}
${empty}
</main>
</div>
<p class="keys" data-js><kbd>/</kbd> search <kbd>↑↓</kbd> move <kbd>enter</kbd> open</p>
</div>`,
};
