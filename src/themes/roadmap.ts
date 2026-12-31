import progress from '../client/progress.js?raw';
import script from '../client/roadmap.js?raw';
import { html, raw } from '../html';
import type { Group, Item } from '../site';
import {
	count,
	description,
	empty,
	exportButton,
	flattenPaths,
	itemAttributes,
	link,
	markerFilters,
	markerList,
	modeToggle,
	repositoryLink,
	searchField,
	stateFilters,
} from './parts';
import css from './roadmap.css?raw';
import { isAboutLearning, isMostlyNested, type ListFacts } from './suits';
import type { Theme } from './theme';

/** Links of a box before the button that shows the others */
const MAX_ROWS = 5;
/** A box with fewer links than these is not worth dividing in two */
const MIN_DIVIDED = 4;

interface Branch {
	title?: string;
	items: Item[];
}

/** A button to show a single link would take the place of that link */
const isLong = ({ items }: Branch) => items.length > MAX_ROWS + 1;

/** The boxes of a section: its own links first, then the ones of each part */
export function toBranches(section: Group): Branch[] {
	const parts = flattenPaths(section.children).map(
		({ path, items }): Branch => ({ title: path, items }),
	);
	const { items } = section;
	if (items.length === 0) return parts;
	if (parts.length > 0 || items.length < MIN_DIVIDED) {
		return [{ items }, ...parts];
	}
	const half = Math.ceil(items.length / 2);
	return [{ items: items.slice(0, half) }, { items: items.slice(half) }];
}

/**
 * Divides the boxes between the two sides of the trunk with similar heights.
 * The first ones go to the left, so that the page keeps the order of the list.
 */
export function toSides(branches: Branch[]): [Branch[], Branch[]] {
	const heightOf = (side: Branch[]) =>
		side.reduce(
			(sum, branch) =>
				sum +
				(isLong(branch) ? MAX_ROWS + 1 : branch.items.length) +
				(branch.title ? 2.5 : 1.5),
			0,
		);
	let best: [Branch[], Branch[]] = [branches, []];
	let least = Number.POSITIVE_INFINITY;
	for (let size = 1; size <= branches.length; size++) {
		const sides: [Branch[], Branch[]] = [
			branches.slice(0, size),
			branches.slice(size),
		];
		const difference = Math.abs(heightOf(sides[0]) - heightOf(sides[1]));
		if (difference < least) [best, least] = [sides, difference];
	}
	return best;
}

const branches = ({ nested }: ListFacts) =>
	`It has ${nested} subsections, which become branches of a diagram`;

export const roadmap: Theme = {
	name: 'roadmap',
	description: 'A whole subject as a diagram, for lists with subsections',
	uses: ['learn'],
	suits: [
		{
			by: 'subject',
			score: 87,
			when: (list) => isAboutLearning(list) && list.nested >= 3,
			reason: ({ nested }) =>
				`It is about learning, and its ${nested} subsections become a diagram`,
		},
		{
			by: 'shape',
			score: 75,
			when: isMostlyNested,
			reason: branches,
		},
		{
			by: 'shape',
			score: 55,
			when: ({ links, nested }) => nested >= 6 && links <= 300,
			reason: branches,
		},
	],
	defaults: {
		color: '#1d4480',
		font: 'inter',
		mode: 'auto',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	display: 'jetbrains-mono',
	surfaces: { light: '#ffffff', dark: '#12294f' },
	css,
	render: (site) => {
		const row = (item: Item, isExtra: boolean) =>
			html`<li ${itemAttributes(item, site)}${isExtra && raw(' data-extra')}>
<button type="button" class="mark" data-done-toggle data-js aria-pressed="false" aria-label="${item.title}: done" title="Mark as done"></button>
<div class="row">${link(item, 'cover')}<p class="text">${description(item)}</p>${markerList(item)}</div>
</li>`;

		const box = (branch: Branch) =>
			html`<div class="branch" data-group data-branch><div class="box">
${branch.title && html`<h3>${branch.title} <span>${branch.items.length}</span></h3>`}
<ul>${branch.items.map((item, index) => row(item, isLong(branch) && index >= MAX_ROWS))}</ul>
${isLong(branch) && html`<button type="button" class="more" data-more data-js aria-expanded="false" data-label="+ ${branch.items.length - MAX_ROWS} more"></button>`}
</div></div>`;

		return html`<header>
<div class="title"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="actions">${searchField()}${repositoryLink(site)}${exportButton}${modeToggle}</div>
</header>
<div class="status" data-js>
<p aria-live="polite"><b><span data-done-total>0</span> of ${site.items.length}</b> done</p>
<div class="bar" aria-hidden="true">${site.groups.map(
			({ id, title, count: length }) =>
				html`<span style="flex-grow:${length}" title="${title}" data-bar="${id}"></span>`,
		)}</div>
<button type="button" data-restart hidden>Start over</button>
</div>
<div class="tools">${stateFilters()}${count(site)}${markerFilters(site)}${
			site.groups.length > 1 &&
			html`<button type="button" class="fold" data-fold data-js>Close all</button>`
		}</div>
<main class="diagram" data-diagram>
${site.groups.map(
	(group) =>
		html`<section class="section" id="${group.id}" data-group data-section>
<h2><button type="button" class="node" data-node aria-expanded="true"><span class="node-title">${group.title}</span><span class="node-count"><span data-js><span data-done-in>0</span> of </span>${group.count}</span><span class="node-line" data-js aria-hidden="true"></span></button></h2>
<div class="sides">${toSides(toBranches(group)).map(
			(side) => html`<div class="side">${side.map(box)}</div>`,
		)}</div>
</section>`,
)}
</main>
${empty}
<aside class="panel" data-panel aria-label="Chosen link" hidden>
<div class="panel-top"><p data-panel-path></p><button type="button" data-panel-close aria-label="Close">✕</button></div>
<h2 data-panel-title tabindex="-1"></h2>
<p data-panel-text></p>
<p class="panel-host" data-panel-host></p>
<a class="go" data-panel-link href="#" target="_blank" rel="noopener">Open</a>
<div class="choice" role="group" aria-label="Your progress">${(
			[
				['todo', 'To do'],
				['done', 'Done'],
				['skipped', 'Skip'],
			] as const
		).map(
			([value, label]) =>
				html`<button type="button" data-set="${value}" aria-pressed="false">${label}</button>`,
		)}</div>
</aside>
<script>${raw(progress + script)}</script>`;
	},
};
