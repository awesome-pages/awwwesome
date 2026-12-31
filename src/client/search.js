// A search page: the first screen only asks, and the results come ranked and
// in pages. What is on the screen is in the address, so it can be shared
(() => {
	const PER_PAGE = 20;
	const TABS = 4;
	const RELATED = 6;
	const one = (selector, from = document) => from.querySelector(selector);
	const all = (selector, from = document) => [
		...from.querySelectorAll(selector),
	];
	const plain = (text) =>
		text
			.toLowerCase()
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '');
	const finder = one('[data-finder]');
	const field = one('[data-search]');
	const results = one('[data-results]');
	const tabs = one('[data-tabs]');
	const status = one('[data-status]');
	const pages = one('[data-pages]');
	const related = one('[data-related]');
	const button = (text, action) => {
		const element = document.createElement('button');
		element.type = 'button';
		element.textContent = text;
		element.addEventListener('click', action);
		return element;
	};
	const number = (value) => value.toLocaleString('en');

	const shelves = all('[data-shelf]').map((element) => ({
		id: element.dataset.go,
		title: element.dataset.shelf,
	}));
	const items = all('[data-item]').map((element, index) => ({
		element,
		index,
		title: plain(element.dataset.name),
		text: plain(one('.text', element)?.textContent ?? ''),
		shelves: element.dataset.shelves.split(' '),
	}));

	// What the page shows
	let isHome = true;
	let shelf = '';
	let page = 1;
	let matches = items;
	let typed = '';

	const wordsOf = (text) => plain(text).split(/\s+/).filter(Boolean);
	/** A word in the name says more than one in the description. */
	const scoreOf = ({ title, text }, words) =>
		words.reduce((sum, word) => {
			const at = title.indexOf(word);
			if (title === word) return sum + 100;
			if (at === 0) return sum + 50;
			if (at > 0) return sum + (/[\p{L}\p{N}]/u.test(title[at - 1]) ? 15 : 30);
			return sum + (text.includes(word) ? 5 : 1);
		}, 0);

	// ---- The address

	const read = () => {
		const hash = decodeURIComponent(location.hash.slice(1));
		const values = new URLSearchParams(location.hash.slice(1));
		// The links of the page have only the section, as in "#games"
		const isShelf = shelves.some(({ id }) => id === hash);
		typed = values.get('q') ?? '';
		field.value = typed;
		const wanted = isShelf ? hash : values.get('in');
		shelf = shelves.some(({ id }) => id === wanted) ? wanted : '';
		page = Math.max(1, Number.parseInt(values.get('page'), 10) || 1);
		isHome = !typed && !shelf && hash !== 'all' && !values.has('page');
	};
	const write = (isStep) => {
		const values = new URLSearchParams();
		if (typed.trim()) values.set('q', typed.trim());
		if (shelf) values.set('in', shelf);
		if (page > 1) values.set('page', page);
		const text = isHome ? '' : `#${values.size > 0 ? values : 'all'}`;
		if (text === location.hash) return;
		const address = text || location.pathname + location.search;
		try {
			// Each letter is not a step to go back to, but a new search is
			if (isStep) history.pushState(null, '', address);
			else history.replaceState(null, '', address);
		} catch {
			// A preview inside another page has no address of its own
		}
	};

	// ---- The words that were searched, in bold

	const unmark = () => {
		for (const hit of all('.hit', results)) {
			const parent = hit.parentNode;
			hit.replaceWith(hit.textContent);
			parent.normalize();
		}
	};
	const mark = (element, words) => {
		const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
		const nodes = [];
		while (walker.nextNode()) nodes.push(walker.currentNode);
		for (const node of nodes) {
			const text = node.data;
			const flat = plain(text);
			// Accents written apart would move the places
			if (flat.length !== text.length) continue;
			const found = [];
			for (const word of words) {
				for (
					let at = flat.indexOf(word);
					at >= 0;
					at = flat.indexOf(word, at + word.length)
				) {
					found.push([at, at + word.length]);
				}
			}
			found.sort((a, b) => a[0] - b[0]);
			const parts = [];
			let last = 0;
			for (const [from, to] of found) {
				if (from < last) continue;
				const hit = document.createElement('b');
				hit.className = 'hit';
				hit.textContent = text.slice(from, to);
				parts.push(text.slice(last, from), hit);
				last = to;
			}
			if (parts.length > 0) node.replaceWith(...parts, text.slice(last));
		}
	};

	// ---- The parts of the page

	const countIn = (id) =>
		matches.filter((item) => item.shelves.includes(id)).length;

	const drawTabs = (counts) => {
		const tab = (id, title, count) => {
			const element = button('', () => go({ shelf: id }));
			const name = document.createElement('span');
			name.className = 'tab-name';
			name.textContent = title;
			element.title = title;
			const amount = document.createElement('span');
			amount.textContent = number(count);
			element.append(name, ' ', amount);
			element.setAttribute('aria-pressed', String(shelf === id));
			return element;
		};
		const shown = counts.slice(0, TABS);
		const current = counts.find(({ id }) => id === shelf);
		if (current && !shown.includes(current)) {
			// First, or it would be out of sight on a phone
			shown.pop();
			shown.unshift(current);
		}
		const others = counts.filter((each) => !shown.includes(each));
		tabs.replaceChildren(
			tab('', 'All', matches.length),
			...shown.map(({ id, title, count }) => tab(id, title, count)),
		);
		tabs.hidden = counts.length < 2;
		if (others.length === 0) return;
		const select = document.createElement('select');
		select.setAttribute('aria-label', 'More sections with results');
		select.append(new Option('More', ''));
		for (const { id, title, count } of others) {
			select.append(new Option(`${title} (${number(count)})`, id));
		}
		select.addEventListener('change', () => go({ shelf: select.value }));
		tabs.append(select);
	};

	const drawRelated = (counts) => {
		const at = shelves.findIndex(({ id }) => id === shelf);
		const names = wordsOf(shelves[at]?.title ?? '').filter(
			(word) => word.length > 3,
		);
		// For a section, the ones with a similar name, and then its neighbors
		const near = shelves
			.map((each, index) => ({
				...each,
				distance:
					Math.abs(index - at) -
					names.filter((name) => plain(each.title).includes(name)).length *
						shelves.length,
			}))
			.sort((a, b) => a.distance - b.distance);
		const found = typed.trim() ? counts : at >= 0 ? near : [];
		const links = found
			.filter(({ id }) => id !== shelf)
			.slice(0, RELATED)
			.map(({ id, title }) => {
				const entry = document.createElement('li');
				const link = document.createElement('a');
				link.href = `#${id}`;
				link.dataset.go = id;
				link.textContent = title;
				entry.append(link);
				return entry;
			});
		one('ul', related).replaceChildren(...links);
		related.hidden = links.length === 0;
	};

	const drawPages = (last) => {
		pages.hidden = last < 2;
		const near = [1, page - 1, page, page + 1, last].filter(
			(each, index, list) =>
				each >= 1 && each <= last && list.indexOf(each) === index,
		);
		const numbers = near.flatMap((each, index) => {
			const element = button(number(each), () => go({ page: each }));
			element.setAttribute('aria-label', `Page ${each}`);
			if (each === page) element.setAttribute('aria-current', 'page');
			if (index === 0 || each - near[index - 1] === 1) return [element];
			const gap = document.createElement('span');
			gap.textContent = '…';
			return [gap, element];
		});
		const previous = button('Previous', () => go({ page: page - 1 }));
		const next = button('Next', () => go({ page: page + 1 }));
		previous.disabled = page === 1;
		next.disabled = page >= last;
		pages.replaceChildren(previous, ...numbers, next);
	};

	const draw = () => {
		finder.dataset.page = isHome ? 'home' : 'results';
		finder.dataset.ready = '';
		const words = wordsOf(typed);
		const counts = shelves
			.map((each) => ({ ...each, count: countIn(each.id) }))
			.filter(({ count }) => count > 0)
			.sort((a, b) => b.count - a.count);
		// A new search can have nothing in the section that was open
		if (shelf && !counts.some(({ id }) => id === shelf)) shelf = '';

		const found = matches
			.filter((item) => !shelf || item.shelves.includes(shelf))
			.map((item) => ({ item, score: scoreOf(item, words) }))
			.sort((a, b) => b.score - a.score || a.item.index - b.item.index)
			.map(({ item }) => item);
		const last = Math.max(1, Math.ceil(found.length / PER_PAGE));
		page = Math.min(page, last);
		const shown = found.slice((page - 1) * PER_PAGE, page * PER_PAGE);

		unmark();
		// The exporter reads what is hidden, and what is in other pages is not
		const inShelf = new Set(found);
		for (const item of items) {
			item.element.hidden = !inShelf.has(item);
			item.element.toggleAttribute('data-shown', false);
		}
		results.append(...found.map(({ element }) => element));
		for (const { element } of shown) {
			element.toggleAttribute('data-shown', true);
			const text = one('.text', element);
			if (words.length > 0 && text) mark(text, words);
		}

		const title = shelves.find(({ id }) => id === shelf)?.title;
		const what =
			words.length > 0
				? `${number(found.length)} ${found.length === 1 ? 'result' : 'results'} for “${typed.trim()}”`
				: `${number(found.length)} ${found.length === 1 ? 'link' : 'links'}`;
		status.textContent = [
			what,
			title && `in ${title}`,
			page > 1 && `, page ${page} of ${number(last)}`,
		]
			.filter(Boolean)
			.join(' ')
			.replace(' ,', ',');
		status.hidden = found.length === 0;
		drawTabs(counts);
		drawRelated(counts);
		drawPages(last);
	};

	/** Goes to another section or page. Without a page, to the first one. */
	const go = (next) => {
		isHome = next.isHome ?? false;
		if (next.typed !== undefined) typed = next.typed;
		if (next.shelf !== undefined) shelf = next.shelf;
		page = next.page ?? 1;
		write(true);
		sync();
		scrollTo({ top: 0, behavior: 'instant' });
		if (!isHome) status.focus({ preventScroll: true });
	};

	// ---- What the visitor does

	// The script of every theme hides what does not match, and then tells
	let isReading = false;
	const sync = () => {
		isReading = true;
		field.value = typed;
		field.dispatchEvent(new Event('input'));
	};
	document.addEventListener('list:update', () => {
		matches = items.filter(({ element }) => !element.hidden);
		if (!isReading) {
			const wasHome = isHome;
			if (field.value !== typed) isHome = false;
			typed = field.value;
			page = 1;
			draw();
			write(wasHome && !isHome);
			if (scrollY > 0) scrollTo({ top: 0, behavior: 'instant' });
		} else draw();
		isReading = false;
	});
	one('[data-form]').addEventListener('submit', (event) => {
		event.preventDefault();
		go({ typed: field.value, shelf });
	});
	finder.addEventListener('click', (event) => {
		if (event.metaKey || event.ctrlKey || event.shiftKey) return;
		const link = event.target.closest('[data-go]');
		const home = event.target.closest('[data-home]');
		if (!link && !home) return;
		event.preventDefault();
		go({ typed: '', shelf: link?.dataset.go ?? '', isHome: Boolean(home) });
		if (home) field.focus();
	});
	one('[data-all]').addEventListener('click', () => {
		go({ typed: '', shelf: '' });
	});
	one('[data-surprise]').addEventListener('click', () => {
		const { element } = items[Math.floor(Math.random() * items.length)];
		go({ typed: element.dataset.name, shelf: '' });
	});
	addEventListener('popstate', () => {
		read();
		sync();
	});
	read();
	// The first update comes with the script of every theme, which is after this
	isReading = true;
})();
