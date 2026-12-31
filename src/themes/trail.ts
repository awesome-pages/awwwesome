import progress from '../client/progress.js?raw';
import script from '../client/trail.js?raw';
import { html, raw } from '../html';
import type { Group, Item } from '../site';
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
	stateFilters,
} from './parts';
import { isAboutLearning } from './suits';
import type { Theme } from './theme';
import css from './trail.css?raw';

/** Names do not fit below the mountain when there are more stages than these */
const MAX_NAMES = 6;

/** The way up, with small descents, from 0 to 100 in both directions */
function climb(stages: number): [number, number][] {
	const steps = Math.max(stages * 4, 12);
	return Array.from({ length: steps + 1 }, (_, step) => {
		const x = step / steps;
		// Sines instead of chance: the same list always has the same mountain
		const relief = Math.sin(step * 1.9) * 5 + Math.sin(step * 0.8) * 6;
		const height = 12 + 80 * x ** 1.25 + relief * Math.sin(Math.PI * x);
		return [Number((x * 100).toFixed(2)), Number((100 - height).toFixed(2))];
	});
}

const tick = raw(
	'<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8.5l3.4 3.4L13 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
);

export const trail: Theme = {
	name: 'trail',
	description: 'A path to follow in order, for lists of things to learn',
	uses: ['learn'],
	suits: [
		{
			by: 'subject',
			score: 90,
			when: (list) => isAboutLearning(list) && list.links <= 100,
			reason:
				'It is about learning, and visitors can mark what they already did',
		},
	],
	defaults: {
		color: '#c2410c',
		font: 'nunito',
		mode: 'auto',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {},
	display: 'archivo',
	surfaces: { light: '#fffdf6', dark: '#1a2620' },
	css,
	render: (site) => {
		// An item in two groups is a single stop
		const numbers = new Map<string, number>();
		for (const { items } of flatten(site.groups)) {
			for (const { id } of items) {
				if (!numbers.has(id)) numbers.set(id, numbers.size + 1);
			}
		}
		const total = numbers.size;
		// A single stage is the whole trail, and its sign would say nothing
		const hasStages = isGrouped(site) && site.groups.length > 1;
		const points = climb(site.groups.length);
		const line = `M${points.map((point) => point.join(' ')).join('L')}`;
		const mountain = raw(
			`<path class="land" d="${line}L100 100L0 100Z"/><path class="way" d="${line}" vector-effect="non-scaling-stroke"/>`,
		);

		const stop = (item: Item) =>
			html`<li ${itemAttributes(item, site)}>
<button type="button" class="point" data-done-toggle data-js aria-pressed="false" aria-label="${item.title}: done" title="Mark as done" data-number="${numbers.get(item.id)}">${tick}</button>
<div class="stop"><div class="stop-text">${link(item, 'cover')}<p class="text">${description(item)}</p>${markerList(item)}</div><div class="stop-end"><span class="host">${item.host}</span><button type="button" class="stop-skip" data-skip-toggle data-js aria-pressed="false" aria-label="Skip ${item.title}"></button></div></div>
</li>`;

		const stage = (group: Group, index: number) =>
			html`<section class="stage" id="${group.id}" data-group>
${
	hasStages &&
	html`<div class="sign"><div class="sign-text"><span class="sign-number">Stage ${index + 1}</span><h2>${group.title}</h2></div><span class="sign-count" data-js><span data-done-in>0</span> of ${group.count}</span></div>`
}
${flatten([group]).map(
	(part) =>
		part.items.length > 0 &&
		html`${part.depth > 0 && html`<h3><span>${part.title}</span></h3>`}<ul>${part.items.map(stop)}</ul>`,
)}
</section>`;

		return html`<header>
<div class="title"><h1>${site.title}</h1>${site.description && html`<p>${site.description}</p>`}</div>
<div class="actions">${searchField('Search the trail…')}${repositoryLink(site)}${exportButton}${modeToggle}</div>
</header>
<div class="profile" data-profile data-points="${points.flat().join(' ')}" data-js>
<p class="profile-count" aria-live="polite"><b><span data-done-total>0</span> of ${total}</b> done <button type="button" class="skipped-total" data-show-skipped hidden></button></p>
<div class="mountain" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${mountain}</svg><svg class="walked" viewBox="0 0 100 100" preserveAspectRatio="none">${mountain}</svg><span class="here"><span>You are here</span></span></div>
${
	hasStages &&
	html`<ol class="${site.groups.length > MAX_NAMES && 'only-numbers'}" aria-hidden="true">${site.groups.map(
		({ id, title }, index) =>
			html`<li data-step="${id}" title="${title}"><b>${index + 1}</b> <span>${title}</span></li>`,
	)}</ol><p class="profile-stage" data-stage-name></p>`
}
</div>
<section class="next" data-next data-js aria-label="Next stop">
<div class="next-text"><p class="next-label"><b data-next-label>Next stop</b> <span data-next-place></span></p><p class="next-title" data-next-title></p><p class="next-description" data-next-description></p><p class="host" data-next-host></p><p class="undo" data-undo role="status"></p></div>
<div class="next-actions"><a class="go" data-next-link href="#" target="_blank" rel="noopener">Continue</a><button type="button" data-next-done>Mark as done</button><button type="button" class="skip" data-next-skip>Skip</button></div>
</section>
<div class="columns">
<main>
<div class="tools">${count(site)}${stateFilters()}${markerFilters(site)}</div>
${site.groups.map(stage)}
${empty}
<div class="summit" data-summit data-js><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M7 21V3l11 4-11 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><p><b data-summit-title>The summit</b> <span data-summit-text></span></p><button type="button" data-unskip hidden>Go back to skipped</button><button type="button" data-restart hidden>Start over</button></div>
</main>
<aside>
${
	hasStages &&
	html`<nav aria-label="Stages"><p class="nav-title">Stages</p><ul>${site.groups.map(
		({ id, title, count: length }) =>
			html`<li><a href="#${id}" data-nav><span class="ring" data-ring="${id}" data-js aria-hidden="true"></span><span class="nav-text">${title}<span class="nav-count"><span data-js><span data-done-of="${id}">0</span> of </span>${length}</span></span></a></li>`,
	)}</ul></nav>`
}
<div class="now" data-now data-js><p><b><span data-done-total>0</span> of ${total}</b></p><span class="now-line" aria-hidden="true"><span data-done-line></span></span><button type="button" data-jump>Go to next stop</button></div>
</aside>
</div>
<script>${raw(progress + script)}</script>`;
	},
};
