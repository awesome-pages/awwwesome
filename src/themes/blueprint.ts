import { html } from '../html';
import type { Group, Item, Site } from '../site';
import css from './blueprint.css?raw';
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
import { hasPapers, word } from './suits';
import type { Theme } from './theme';

const number = (index: number) => String(index + 1).padStart(2, '0');

/** Sheets are numbered as in a set of drawings: A-01, A-02… */
const sheet = (index: number) => `A-${number(index)}`;

const row = (item: Item, site: Site) =>
	html`<li ${itemAttributes(item, site)}><div class="name">${link(item, 'cover')}<p class="host">${item.host}</p></div><p class="text">${description(item)}</p>${markerList(item)}</li>`;

/** The sections inside a sheet are its details: A-01.1, A-01.2… */
const list = (
	group: Group,
	site: Site,
	code: string,
): ReturnType<typeof html> =>
	html`${
		group.items.length > 0 &&
		html`<ul class="links">${group.items.map((item) => row(item, site))}</ul>`
	}${group.children.map((child, index) => {
		const detail = `${code}.${index + 1}`;
		return html`<section id="${child.id}" data-group><h3><span data-code="${detail}">${child.title}</span> <span class="number" data-group-count>${child.count}</span></h3>${list(child, site, detail)}</section>`;
	})}`;

const ENGINEERING = word(
	'electronics|hardware|pcbs?|kicad|circuits?|fpgas?|arduino|raspberry pi|esp32|esp8266|cad|3d[ -]print(?:ing|ers?)|mechanical|mechatronics|(?:civil|structural|electrical) engineering|(?<!weekly )robotics?|drones?|(?<!composable )architecture|system design',
);

export const blueprint: Theme = {
	name: 'blueprint',
	description: 'A technical drawing, with a numbered sheet for each section',
	uses: ['tools', 'visual'],
	suits: [
		{
			by: 'subject',
			score: 82,
			when: (list) => ENGINEERING.test(list.title) && !hasPapers(list),
			reason:
				'It is about things to build, and this one is a technical drawing',
		},
	],
	defaults: {
		color: '#f59e0b',
		font: 'jetbrains-mono',
		mode: 'dark',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	surfaces: { light: '#f3f7fb', dark: '#071a33' },
	css,
	// The numbers of the sheets are drawn by the styles, so that titles stay clean
	render: (site) => html`<div class="drawing">
<header>
<div class="title"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="tools">${repositoryLink(site)}${exportButton}${modeToggle}</div>
</header>
<div class="tools finder" data-js>${searchField()}${markerFilters(site)}${count(site)}</div>
<div class="layout">
${
	isGrouped(site) &&
	html`<details open data-folded><summary>Sheet index</summary><nav aria-label="Sections"><ul>${site.groups.map(
		(group, index) =>
			html`<li><a href="#${group.id}" data-nav data-code="${sheet(index)}"><span>${group.title}</span> <span class="number">${group.count}</span></a></li>`,
	)}</ul></nav></details>`
}
<main>
${site.groups.map(
	(group, index) =>
		html`<section class="sheet" id="${group.id}" data-group>${isGrouped(site) && html`<h2 data-number="${number(index)}"><span class="label" data-code="${sheet(index)}">${group.title}</span> <span class="dimension"><span class="value"><span data-group-count>${group.count}</span> links</span></span></h2>`}${list(group, site, sheet(index))}</section>`,
)}
${empty}
<div class="block" aria-hidden="true"><p class="wide"><span>Project</span> ${site.title}</p><p><span>Sheets</span> ${number(site.groups.length - 1)}</p><p><span>Links</span> ${site.items.length}</p><p><span>Scale</span> 1:1</p></div>
</main>
</div>
</div>`,
};
