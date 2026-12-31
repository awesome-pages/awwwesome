// Shows as unread the links that were not in the list when the visitor last
// came. The first visit has nothing to compare with, so nothing is new in it
(() => {
	const one = (selector, from = document) => from.querySelector(selector);
	const all = (selector, from = document) => [
		...from.querySelectorAll(selector),
	];
	const chat = one('[data-chat]');
	const talk = one('[data-talk]');
	const entries = one('[data-entries]');
	const stops = all('[data-item]');
	const addressOf = (item) => one('[data-link]', item).getAttribute('href');
	const isNarrow = () => !matchMedia('(min-width: 60rem)').matches;

	const key = `awwwesome:known:${location.pathname.replace(/index\.html$/, '')}`;
	let known = null;
	try {
		const saved = JSON.parse(localStorage.getItem(key));
		if (Array.isArray(saved)) known = new Set(saved);
	} catch {}
	const isNew = new Set(
		known ? stops.filter((item) => !known.has(addressOf(item))) : [],
	);
	const save = () => {
		// Without the ones that left the list, or it would only grow
		const now = stops.map(addressOf).filter((address) => known.has(address));
		try {
			localStorage.setItem(key, JSON.stringify([...new Set(now)]));
		} catch {}
	};
	known ??= new Set(stops.map(addressOf));
	save();

	const talks = all('[data-sheet]').map((sheet) => ({
		sheet,
		entry: one(`[data-open][href="#${CSS.escape(sheet.id)}"]`, entries),
		news: all('[data-item]', sheet).filter((item) => isNew.has(item)),
		isRead: false,
	}));
	const unread = ({ news, isRead }) => (isRead ? 0 : news.length);

	// The new messages go to the end of their conversation, as in any chat
	for (const { sheet, entry, news } of talks) {
		if (news.length === 0) continue;
		const list = document.createElement('ul');
		for (const item of news) {
			item.setAttribute('data-new', '');
			const part = item.closest('[data-part]')?.dataset.part;
			if (part) {
				const label = document.createElement('span');
				label.className = 'part';
				label.textContent = part;
				one('.bubble', item).prepend(label);
			}
			list.append(item);
		}
		const line = document.createElement('p');
		line.className = 'line';
		const text = document.createElement('span');
		text.textContent = `${news.length} new since your last visit`;
		line.append(text);
		const place = document.createElement('section');
		place.setAttribute('data-group', '');
		place.setAttribute('data-news', '');
		place.append(line, list);
		one('.messages', sheet).append(place);
		one('[data-last]', entry).textContent = news.at(-1).dataset.name;
	}
	// Conversations with news come first, and one of them is the one that opens
	talks.sort((a, b) => Boolean(b.news.length) - Boolean(a.news.length));
	const bar = one('[data-next]');
	for (const { sheet, entry } of talks) {
		entries.append(entry.closest('li'));
		talk.insertBefore(sheet, bar);
	}

	const show = () => {
		for (const each of talks) {
			const amount = unread(each);
			const mark = one('[data-unread]', each.entry);
			mark.hidden = amount === 0;
			mark.textContent = amount;
			mark.title = `${amount} new`;
			each.entry.toggleAttribute('data-has-news', amount > 0);
		}
	};
	const current = () =>
		talks.find(({ sheet }) => sheet.hasAttribute('data-active'));

	let shown;
	/** What is on the screen was read, and the next one is offered */
	const read = () => {
		const now = current();
		if (!now || (isNarrow() && !chat.hasAttribute('data-reading'))) return;
		if (!now.isRead && now.news.length > 0) {
			now.isRead = true;
			for (const item of now.news) known.add(addressOf(item));
			save();
			show();
		}
		const others = talks.filter((each) => each !== now && !each.sheet.hidden);
		const next =
			others.find((each) => unread(each) > 0) ??
			talks.slice(talks.indexOf(now) + 1).find(({ sheet }) => !sheet.hidden);
		bar.hidden = !next;
		if (next) {
			one('[data-next-label]').textContent =
				unread(next) > 0 ? 'Next with news:' : 'Next:';
			one('[data-next-name]').textContent = one('h2', next.sheet).textContent;
			one('button', bar).onclick = () => next.entry.click();
		}
		if (shown === now) return;
		shown = now;
		const messages = one('.messages', now.sheet);
		const news = one('[data-news]:not([hidden])', now.sheet);
		messages.scrollTop = news ? news.offsetTop - 80 : 0;
	};
	document.addEventListener('list:update', read);

	// On a small screen, the list and the conversation take turns
	const enter = () => {
		chat.setAttribute('data-reading', '');
		read();
	};
	const leave = () => {
		chat.removeAttribute('data-reading');
		current()?.entry.focus();
		// Entering the same conversation again goes to its news or to its start
		shown = undefined;
	};
	for (const { entry, sheet } of talks) {
		entry.addEventListener('click', () => {
			// After the page itself opens it
			setTimeout(() => {
				enter();
				one('h2', sheet).focus({ preventScroll: true });
			});
		});
	}
	for (const button of all('[data-back]')) {
		button.addEventListener('click', () => {
			history.replaceState(null, '', location.pathname + location.search);
			leave();
		});
	}
	addEventListener('hashchange', () => {
		if (location.hash) enter();
		else leave();
	});
	if (document.getElementById(decodeURIComponent(location.hash.slice(1)))) {
		chat.setAttribute('data-reading', '');
	}

	const views = all('[data-view]');
	one('[data-views]').hidden = isNew.size === 0;
	one('[data-news-total]').textContent = new Set(
		[...isNew].map((item) => item.dataset.item),
	).size;
	const choose = (view) => {
		for (const button of views) {
			button.setAttribute('aria-pressed', String(button.dataset.view === view));
		}
		for (const item of stops) {
			item.toggleAttribute('data-left-out', view === 'new' && !isNew.has(item));
		}
	};
	for (const button of views) {
		button.addEventListener('click', () => {
			choose(button.dataset.view);
			one('[data-search]').dispatchEvent(new Event('input'));
		});
	}
	one('[data-clear]').addEventListener('click', () => choose('all'));
	show();
})();
