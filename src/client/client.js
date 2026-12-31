// Search, filters and shortcuts of every theme. Themes only add the data-*
// attributes that they need, and the page still reads well without this.
(() => {
	const root = document.documentElement;
	const all = (selector, from = document) => [
		...from.querySelectorAll(selector),
	];
	const one = (selector) => document.querySelector(selector);
	const plain = (text) =>
		text
			.toLowerCase()
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '');
	const split = (value) => (value ? value.split(' ') : []);

	const items = all('[data-item]').map((element, index) => ({
		element,
		index,
		id: element.dataset.item,
		name: element.dataset.name,
		text: plain(`${element.textContent} ${element.dataset.host}`),
		markers: split(element.dataset.markers),
		sections: split(element.dataset.sections),
	}));
	const groups = all('[data-group]').reverse();
	const navigation = all('[data-nav]');
	const total = new Set(items.map(({ id }) => id)).size;
	const search = one('[data-search]');
	const sort = one('[data-sort]');
	const chosen = new Set();
	let section = '';

	// Sheets: sections of which only one is open at a time
	const sheets = all('[data-sheet]');
	const openers = all('[data-open]');
	const target = (hash) => document.getElementById(hash.slice(1));
	const sheetOf = (hash) => target(hash)?.closest('[data-sheet]');
	let sheet = sheetOf(location.hash) ?? sheets[0];
	function open(next) {
		sheet = next;
		for (const other of sheets) {
			other.toggleAttribute('data-active', other === next);
		}
		for (const opener of openers) {
			if (sheetOf(opener.hash) === next) {
				opener.setAttribute('aria-current', 'true');
			} else opener.removeAttribute('aria-current');
		}
	}
	const isShown = (element) =>
		!element.hidden && !element.closest('[data-sheet]:not([data-active])');

	function update() {
		const words = plain(search?.value ?? '')
			.split(/\s+/)
			.filter(Boolean);
		const shown = new Set();
		for (const item of items) {
			const visible =
				!item.element.hasAttribute('data-left-out') &&
				(!section || item.sections.includes(section)) &&
				(chosen.size === 0 || item.markers.some((m) => chosen.has(m))) &&
				words.every((word) => item.text.includes(word));
			item.element.hidden = !visible;
			if (visible) shown.add(item.id);
		}
		for (const group of groups) {
			const { length } = group.querySelectorAll('[data-item]:not([hidden])');
			group.hidden = length === 0;
			const count = group.querySelector('[data-group-count]');
			if (count) count.textContent = length;
		}
		for (const link of navigation) {
			link.parentElement.hidden =
				document.getElementById(link.hash.slice(1))?.hidden ?? false;
		}
		for (const opener of openers) {
			const entry = opener.closest('li');
			const place = target(opener.hash);
			if (!entry || !place) continue;
			entry.hidden = place.hidden;
			opener.querySelector('[data-open-count]').textContent =
				place.querySelectorAll('[data-item]:not([hidden])').length;
		}
		if (sheet?.hidden) open(sheets.find((one) => !one.hidden) ?? sheet);
		for (const count of all('[data-count]')) {
			count.textContent =
				shown.size === total
					? `${total} links`
					: `${shown.size} of ${total} links`;
		}
		const empty = one('[data-empty]');
		if (empty) empty.hidden = shown.size > 0;
		document.dispatchEvent(new Event('list:update'));
	}

	function press(buttons, isPressed) {
		for (const button of buttons) {
			button.setAttribute('aria-pressed', String(isPressed(button)));
		}
	}

	search?.addEventListener('input', update);

	const markers = all('[data-marker]');
	for (const button of markers) {
		button.addEventListener('click', () => {
			const { marker } = button.dataset;
			if (!chosen.delete(marker)) chosen.add(marker);
			press(markers, (b) => chosen.has(b.dataset.marker));
			update();
		});
	}

	const select = one('select[data-section-filter]');
	const tabs = all('button[data-section-filter]');
	// Only the markers that the section has. One that goes away is not chosen
	// anymore, or else it would leave the page empty
	const offerMarkers = () => {
		const found = new Set(
			items
				.filter(({ sections }) => !section || sections.includes(section))
				.flatMap((item) => item.markers),
		);
		for (const button of markers) {
			const { marker } = button.dataset;
			button.hidden = !found.has(marker);
			if (button.hidden) chosen.delete(marker);
		}
		press(markers, (b) => chosen.has(b.dataset.marker));
		const group = markers[0]?.parentElement;
		if (group) group.hidden = found.size === 0;
	};
	const showSection = (id) => {
		section = id;
		offerMarkers();
		if (select) select.value = id;
		press(tabs, (tab) => tab.value === id);
		update();
	};
	select?.addEventListener('change', () => showSection(select.value));
	for (const tab of tabs) {
		tab.addEventListener('click', () => showSection(tab.value));
	}

	sort?.addEventListener('change', () => {
		const byName = sort.value === 'name';
		const sorted = [...items].sort((a, b) =>
			byName ? a.name.localeCompare(b.name) : a.index - b.index,
		);
		for (const { element } of sorted) element.parentElement.append(element);
		update();
	});

	// Titles of a table that sort it, and invert the order when used again
	const columns = all('[data-sort-column]');
	for (const button of columns) {
		button.addEventListener('click', () => {
			const title = button.closest('th');
			const isInverted = title.getAttribute('aria-sort') === 'ascending';
			for (const other of columns) {
				other.closest('th').removeAttribute('aria-sort');
			}
			title.setAttribute('aria-sort', isInverted ? 'descending' : 'ascending');
			const text = ({ element }) =>
				element.cells[title.cellIndex].textContent.trim();
			const sorted = [...items].sort((a, b) => {
				const [x, y] = [text(a), text(b)];
				// Empty cells stay at the end in both orders
				if (!x || !y) return x ? -1 : y ? 1 : 0;
				return x.localeCompare(y) * (isInverted ? -1 : 1);
			});
			for (const { element } of sorted) element.parentElement.append(element);
		});
	}

	for (const opener of openers) {
		// Opens before the browser follows the address, so that it can scroll there
		opener.addEventListener('click', () => {
			open(sheetOf(opener.hash));
			document.dispatchEvent(new Event('list:update'));
		});
	}
	if (sheets.length > 0) {
		addEventListener('hashchange', () => {
			const next = sheetOf(location.hash);
			if (!next || next === sheet) return;
			open(next);
			document.dispatchEvent(new Event('list:update'));
		});
	}

	one('[data-clear]')?.addEventListener('click', () => {
		if (search) search.value = '';
		chosen.clear();
		press(markers, () => false);
		showSection('');
		search?.focus();
	});

	one('[data-mode-toggle]')?.addEventListener('click', () => {
		const isDark = root.dataset.mode
			? root.dataset.mode === 'dark'
			: matchMedia('(prefers-color-scheme: dark)').matches;
		root.dataset.mode = isDark ? 'light' : 'dark';
		try {
			localStorage.setItem('awwwesome:mode', root.dataset.mode);
		} catch {}
	});

	for (const button of all('[data-copy]')) {
		button.addEventListener('click', async () => {
			try {
				await navigator.clipboard.writeText(button.dataset.copy);
				button.dataset.copied = '';
				setTimeout(() => delete button.dataset.copied, 1500);
			} catch {}
		});
	}

	// Favorites stay in this browser. Sites of an owner share the same storage,
	// so each address has its own
	const stars = all('[data-favorite]');
	if (stars.length > 0) {
		const key = `awwwesome:favorites:${location.pathname.replace(/index\.html$/, '')}`;
		const row = one('[data-favorites]');
		const linkOf = (element) => element.querySelector('[data-link]');
		const addressOf = (star) =>
			linkOf(star.closest('[data-item]')).getAttribute('href');
		let favorites = [];
		try {
			const saved = JSON.parse(localStorage.getItem(key));
			if (Array.isArray(saved)) favorites = saved;
		} catch {}
		const show = () => {
			press(stars, (star) => favorites.includes(addressOf(star)));
			const links = favorites.flatMap((address) => {
				const item = items.find(
					({ element }) => linkOf(element).getAttribute('href') === address,
				);
				if (!item) return [];
				const link = document.createElement('a');
				link.textContent = item.name;
				Object.assign(link, {
					href: address,
					target: '_blank',
					rel: 'noopener',
				});
				const entry = document.createElement('li');
				entry.append(link);
				return [entry];
			});
			row.hidden = links.length === 0;
			row.querySelector('ul').replaceChildren(...links);
		};
		for (const star of stars) {
			star.addEventListener('click', () => {
				const address = addressOf(star);
				favorites = favorites.includes(address)
					? favorites.filter((other) => other !== address)
					: [...favorites, address];
				try {
					localStorage.setItem(key, JSON.stringify(favorites));
				} catch {}
				show();
			});
		}
		show();
	}

	const exporter = one('[data-exporter]');
	if (exporter) {
		const form = exporter.querySelector('form');
		const scope = exporter.querySelector('[data-export-scope]');
		const folders = JSON.parse(
			exporter.querySelector('[data-folders]').textContent,
		);
		// An item can be in two groups of the page, but it is a single bookmark
		const unique = (list) => [
			...new Map(list.map((item) => [item.id, item])).values(),
		];
		const filtered = () => unique(items.filter((i) => !i.element.hidden));

		one('[data-export]')?.addEventListener('click', () => {
			const { length } = filtered();
			const isFiltered = length > 0 && length < total;
			scope.hidden = !isFiltered;
			form.elements.scope.value = isFiltered ? 'filtered' : 'all';
			exporter.querySelector('[data-export-count]').textContent = length;
			exporter.returnValue = '';
			exporter.showModal();
		});
		exporter.addEventListener('click', (event) => {
			if (event.target === exporter) exporter.close();
		});
		form.addEventListener('submit', (event) => {
			if (event.submitter?.value !== 'download') return;
			const chosenItems =
				form.elements.scope.value === 'filtered' ? filtered() : unique(items);
			const file = toBookmarks(
				document.title,
				chosenItems,
				form.elements.folders?.checked ? folders : [],
			);
			const url = URL.createObjectURL(new Blob([file], { type: 'text/html' }));
			const link = document.createElement('a');
			link.href = url;
			link.download = 'bookmarks.html';
			link.click();
			setTimeout(() => URL.revokeObjectURL(url), 10000);
		});
	}

	// The format of Netscape, which every browser imports. Chrome reads it line
	// by line, so each folder and each link needs a line of its own.
	function toBookmarks(title, list, folders) {
		const safe = (text) =>
			text
				.replace(/\s+/g, ' ')
				.replace(/&/g, '&amp;')
				.replace(/</g, '&lt;')
				.replace(/>/g, '&gt;')
				.replace(/"/g, '&quot;');
		const titles = new Map(folders.map((folder) => [folder.id, folder.title]));
		const top = { items: [], children: new Map() };
		// Starts from the sections so that folders follow the order of the list
		const place = new Map(folders.map(({ id }, index) => [id, index]));
		const last = (item) => place.get(item.sections.at(-1)) ?? -1;
		const sorted = [...list].sort((a, b) => last(a) - last(b));
		for (const item of sorted) {
			let folder = top;
			for (const id of item.sections) {
				if (!titles.has(id)) continue;
				if (!folder.children.has(id)) {
					folder.children.set(id, { items: [], children: new Map() });
				}
				folder = folder.children.get(id);
			}
			folder.items.push(item);
		}
		const write = (name, { items, children }, indent) => [
			`${indent}<DT><H3>${safe(name)}</H3>`,
			`${indent}<DL><p>`,
			...items.map(({ name, element }) => {
				const href = element.querySelector('[data-link]').getAttribute('href');
				return `${indent}    <DT><A HREF="${safe(href)}">${safe(name)}</A>`;
			}),
			...[...children].flatMap(([id, folder]) =>
				write(titles.get(id), folder, `${indent}    `),
			),
			`${indent}</DL><p>`,
		];
		return [
			'<!DOCTYPE NETSCAPE-Bookmark-file-1>',
			'<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
			'<TITLE>Bookmarks</TITLE>',
			'<H1>Bookmarks</H1>',
			'<DL><p>',
			...write(title, top, '    '),
			'</DL><p>',
			'',
		].join('\n');
	}

	const isTyping = (target) =>
		target.matches('input, select, textarea, [contenteditable]');
	document.addEventListener('keydown', (event) => {
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		if (event.key === '/' && !isTyping(event.target)) {
			event.preventDefault();
			search?.focus();
		} else if (event.key === 'Escape' && event.target === search) {
			search.value = '';
			update();
		}
	});

	// Navigation that is always open on wide screens and folded on narrow ones
	const folded = one('[data-folded]');
	if (folded) {
		const wide = matchMedia('(min-width: 60rem)');
		const fold = () => {
			folded.open = wide.matches;
		};
		wide.addEventListener('change', fold);
		folded.addEventListener('click', (event) => {
			if (event.target.closest('a') && !wide.matches) folded.open = false;
		});
		fold();
	}

	// Marks in the navigation the section being read
	if (navigation.length > 0) {
		const visible = new Set();
		const mark = (current) => {
			for (const link of navigation) {
				if (link === current) link.setAttribute('aria-current', 'true');
				else link.removeAttribute('aria-current');
			}
		};
		mark(navigation[0]);
		const observer = new IntersectionObserver(
			(entries) => {
				for (const { target, isIntersecting } of entries) {
					if (isIntersecting) visible.add(target.id);
					else visible.delete(target.id);
				}
				const current = navigation.findLast((link) =>
					visible.has(link.hash.slice(1)),
				);
				if (current) mark(current);
			},
			{ rootMargin: '-15% 0px -80%' },
		);
		for (const group of groups) if (group.id) observer.observe(group);
	}

	// List with a selected item that the keyboard moves, and its details in a
	// panel if there is one
	const pane = one('[data-pane]');
	if (pane || one('[data-cursor]')) {
		let selected = null;
		const shownItems = () =>
			items
				.map(({ element }) => element)
				.filter(isShown)
				.sort((a, b) =>
					a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
						? -1
						: 1,
				);
		const choose = (element) => {
			if (element === selected) return;
			selected?.removeAttribute('data-selected');
			selected = element;
			pane?.replaceChildren();
			if (!element) return;
			element.setAttribute('data-selected', '');
			if (!pane) return;
			const template = element.querySelector('[data-detail]');
			pane.append(...template.cloneNode(true).childNodes);
		};
		const move = (step) => {
			const list = shownItems();
			const next = list[list.indexOf(selected) + step];
			if (next) {
				choose(next);
				next.querySelector('a').focus();
			} else if (step < 0) search?.focus();
		};

		document.addEventListener('list:update', () => {
			if (!selected || !isShown(selected)) choose(shownItems()[0] ?? null);
		});
		let timer;
		for (const { element } of items) {
			element.addEventListener('focusin', () => choose(element));
			// The delay lets the pointer cross other items on its way to the panel
			element.addEventListener('mouseenter', () => {
				clearTimeout(timer);
				timer = setTimeout(() => choose(element), 90);
			});
			element.addEventListener('mouseleave', () => clearTimeout(timer));
		}
		document.addEventListener('keydown', (event) => {
			const inList = event.target.closest('[data-item]');
			const idle = event.target === document.body;
			if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
				if (event.target !== search && !inList && !idle) return;
				event.preventDefault();
				if (event.target === search && event.key === 'ArrowDown') {
					selected?.querySelector('a').focus();
				} else move(event.key === 'ArrowDown' ? 1 : -1);
			} else if (event.key === 'Enter' && event.target === search) {
				selected?.querySelector('a').click();
			}
		});
	}

	open(sheet);
	update();
})();
