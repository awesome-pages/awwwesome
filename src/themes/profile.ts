import { z } from 'zod';
import { type Html, html } from '../html';
import { areProfiles, findNetwork, networkIcon } from '../networks';
import type { Group, Item, Site } from '../site';
import {
	description,
	isGrouped,
	itemAttributes,
	link,
	markerList,
	modeToggle,
} from './parts';
import css from './profile.css?raw';
import type { Theme } from './theme';

export const BUTTONS = ['rounded', 'square', 'outline', 'shadow'] as const;
export const BACKGROUNDS = ['gradient', 'plain', 'pattern'] as const;

export interface ProfileSettings {
	avatar?: string;
	buttons: (typeof BUTTONS)[number];
	background: (typeof BACKGROUNDS)[number];
}

const button = (item: Item, site: Site) => {
	const network = findNetwork(item);
	const text = description(item);
	return html`<li class="button" ${itemAttributes(item, site)}>${network && networkIcon(network)}<div>${link(item, 'cover')}${text && html`<p class="text">${text}</p>`}${markerList(item)}</div></li>`;
};

const icon = (item: Item, site: Site) => {
	const network = findNetwork(item);
	return html`<li ${itemAttributes(item, site)} title="${item.title}">${network && networkIcon(network)}${link(item, 'cover')}</li>`;
};

const links = ({ items, children }: Group, site: Site): Html =>
	html`${
		items.length > 0 &&
		(areProfiles(items)
			? html`<ul class="icons">${items.map((item) => icon(item, site))}</ul>`
			: html`<ul class="buttons">${items.map((item) => button(item, site))}</ul>`)
	}${children.map(
		(child) =>
			html`<section id="${child.id}" data-group><h3 ${areProfiles(child.items) && html`class="unseen"`}>${child.title}</h3>${links(child, site)}</section>`,
	)}`;

export const profile: Theme<ProfileSettings> = {
	name: 'profile',
	description:
		'A photo and big buttons, for the links of a person or a project',
	uses: ['few'],
	suits: [
		{
			by: 'shape',
			score: 95,
			when: ({ links, top }) => links <= 8 || (links <= 15 && top <= 3),
			reason: ({ links }) =>
				`With only ${links === 1 ? '1 link' : `${links} links`}, each one can be a big button`,
		},
	],
	defaults: {
		color: '#6d28d9',
		font: 'plus-jakarta-sans',
		mode: 'auto',
		groupBy: 'section',
		sortBy: 'original',
	},
	extras: {
		avatar: z
			.string()
			.trim()
			.url('must be the address of a picture')
			.regex(/^https:\/\//i, 'must start with https://')
			.optional(),
		buttons: z.enum(BUTTONS).default(BUTTONS[0]),
		background: z.enum(BACKGROUNDS).default(BACKGROUNDS[0]),
	},
	surfaces: { light: '#ffffff', dark: '#121217' },
	hasTools: false,
	css,
	render: (
		site,
		{ avatar, buttons, background },
	) => html`<div class="profile" data-buttons="${buttons}" data-background="${background}">
${modeToggle}
<header>
${
	avatar
		? html`<img class="avatar" src="${avatar}" alt="" width="112" height="112" referrerpolicy="no-referrer">`
		: html`<div class="avatar" aria-hidden="true">${[...site.title.trim()][0]?.toUpperCase()}</div>`
}
<h1>${site.title}</h1>
${site.description && html`<p>${site.description}</p>`}
</header>
<main>
${site.groups.map(
	(group) =>
		html`<section id="${group.id}" data-group>${isGrouped(site) && html`<h2 ${areProfiles(group.items) && group.children.length === 0 && html`class="unseen"`}>${group.title}</h2>`}${links(group, site)}</section>`,
)}
</main>
</div>`,
};
