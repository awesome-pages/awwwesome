// Remembers in this browser the links already opened, and moves the selection
(() => {
	const all = (selector, from = document) => [
		...from.querySelectorAll(selector),
	];
	const key = `awwwesome:found:${location.pathname.replace(/index\.html$/, '')}`;
	const items = all('[data-item]');
	const addressOf = (item) =>
		item.querySelector('[data-link]').getAttribute('href');
	// An item can be in two groups, and an address in two items
	const amount = (list) => new Set(list.map((item) => item.dataset.item)).size;
	let found = new Set();
	try {
		const saved = JSON.parse(localStorage.getItem(key));
		if (Array.isArray(saved)) found = new Set(saved);
	} catch {}

	const show = () => {
		for (const item of items) {
			item.toggleAttribute('data-found', found.has(addressOf(item)));
		}
		for (const counter of all('[data-found-in]')) {
			const box = counter.closest('[data-group]');
			const { length } = all('[data-item][data-found]', box);
			const isComplete = length === all('[data-item]', box).length;
			counter.textContent = length;
			box.toggleAttribute('data-complete', isComplete);
			document
				.querySelector(`[data-post="${box.id}"]`)
				?.toggleAttribute('data-complete', isComplete);
		}
		const total = amount(items.filter((item) => found.has(addressOf(item))));
		document.querySelector('[data-found-total]').textContent = total;
		document.querySelector('[data-state="found"] b').textContent = total;
		document.querySelector('[data-state="missing"] b').textContent =
			amount(items) - total;
		document.querySelector('[data-found-bar]').style.width =
			`${(total / amount(items)) * 100}%`;
		mark();
	};
	const pane = document.querySelector('[data-pane]');
	// Short sounds made by the browser, silent until the visitor asks for them.
	// Each note is a frequency, one after the other
	const SOUNDS = {
		move: [660],
		appear: [523, 784, 1047],
		found: [784, 988, 1175, 1568],
	};
	const speaker = document.querySelector('[data-sounds]');
	let isLoud = false;
	let audio;
	try {
		isLoud = localStorage.getItem('awwwesome:sounds') === 'on';
	} catch {}
	const play = (name) => {
		if (!isLoud) return;
		try {
			audio ??= new AudioContext();
			audio.resume();
			SOUNDS[name].forEach((frequency, index) => {
				const start = audio.currentTime + index * 0.07;
				const note = audio.createOscillator();
				const volume = audio.createGain();
				note.type = 'square';
				note.frequency.value = frequency;
				volume.gain.setValueAtTime(0.04, start);
				volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
				note.connect(volume).connect(audio.destination);
				note.start(start);
				note.stop(start + 0.1);
			});
		} catch {}
	};
	speaker.setAttribute('aria-pressed', String(isLoud));
	speaker.addEventListener('click', () => {
		isLoud = !isLoud;
		speaker.setAttribute('aria-pressed', String(isLoud));
		try {
			localStorage.setItem('awwwesome:sounds', isLoud ? 'on' : 'off');
		} catch {}
		play('appear');
	});
	document.addEventListener('keydown', ({ key, target }) => {
		const isInside = target.closest?.('[data-item], [data-options]');
		if (isInside && key.startsWith('Arrow')) play('move');
	});

	const visit = document.querySelector('[data-visit]');
	const mark = () => {
		const selected = document.querySelector('[data-selected]');
		// Without results there is nothing to visit
		visit.closest('aside').hidden = !selected;
		if (!selected) return;
		visit.href = addressOf(selected);
		visit.setAttribute('aria-label', `Visit ${selected.dataset.name}`);
		pane.toggleAttribute('data-found', selected.hasAttribute('data-found'));
	};
	new MutationObserver(mark).observe(pane, { childList: true });

	const open = (event) => {
		if (event.type === 'auxclick' && event.button !== 1) return;
		const link = event.target.closest('[data-link], [data-visit]');
		if (!link) return;
		const address = link.getAttribute('href');
		play(found.has(address) ? 'move' : 'found');
		found.add(address);
		try {
			localStorage.setItem(key, JSON.stringify([...found]));
		} catch {}
		show();
	};
	document.addEventListener('click', open);
	document.addEventListener('auxclick', open);

	// Only the links already opened, or only the others. The choice is applied
	// when made: a link that is opened does not vanish under the pointer
	const states = all('[data-state]');
	const search = document.querySelector('[data-search]');
	const choose = (state) => {
		for (const button of states) {
			button.setAttribute(
				'aria-pressed',
				String(button.dataset.state === state),
			);
		}
		for (const item of items) {
			const isFound = item.hasAttribute('data-found');
			item.toggleAttribute(
				'data-left-out',
				state !== 'all' && isFound !== (state === 'found'),
			);
		}
	};
	for (const button of states) {
		button.addEventListener('click', () => {
			choose(button.dataset.state);
			search.dispatchEvent(new Event('input'));
		});
	}
	document
		.querySelector('[data-clear]')
		.addEventListener('click', () => choose('all'));

	for (const button of all('[data-step]')) {
		button.addEventListener('click', () => {
			const shown = items.filter((item) => item.offsetParent);
			const current = shown.findIndex((item) =>
				item.hasAttribute('data-selected'),
			);
			const step = Number(button.dataset.step);
			let next = shown[(current + step + shown.length) % shown.length];
			if (step === 0) {
				const others = shown.filter((_, index) => index !== current);
				const fresh = others.filter((i) => !i.hasAttribute('data-found'));
				const from = fresh.length > 0 ? fresh : others;
				next = from[Math.floor(Math.random() * from.length)];
			}
			if (!next) return;
			play('appear');
			// The focus selects the creature, and then comes back to the button
			next.querySelector('a').focus({ preventScroll: true });
			button.focus({ preventScroll: true });
			next.scrollIntoView({ block: 'center' });
		});
	}
	show();

	// The arrows move through the menu as in a game: two rows of two
	const options = all('[data-options] > *');
	const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 };
	document
		.querySelector('[data-options]')
		.addEventListener('keydown', (event) => {
			const move = moves[event.key];
			if (!move) return;
			event.preventDefault();
			options[options.indexOf(event.target) + move]?.focus();
		});

	// The explorer goes along the trail as the page scrolls, past a post for
	// each section
	const trail = document.querySelector('[data-trail]');
	const walker = trail.querySelector('.walker');
	const posts = all('[data-post]', trail);
	let position = 0;
	let rest;
	const length = () =>
		Math.max(document.documentElement.scrollHeight - innerHeight, 1);
	// The posts are at the same distance from each other, whatever the size of
	// the sections, so the explorer is faster through the long ones
	let stops = [[0, 0]];
	const placeAt = (scroll) => {
		const next = stops.findIndex(([top]) => top > scroll);
		if (next < 0) return stops.at(-1)[1];
		if (next === 0) return 0;
		const [[top, at], [nextTop, nextAt]] = [stops[next - 1], stops[next]];
		return at + ((scroll - top) / (nextTop - top)) * (nextAt - at);
	};
	const walk = () => {
		const next = placeAt(scrollY + 1);
		if (next === position) return;
		walker.toggleAttribute('data-back', next < position);
		walker.setAttribute('data-walking', '');
		position = next;
		trail.style.setProperty('--at', next);
		const current = posts.findLast(
			(post) =>
				!post.hidden &&
				Number(post.style.getPropertyValue('--at')) <= next + 0.002,
		);
		for (const post of posts) {
			post.toggleAttribute('data-current', post === current);
		}
		clearTimeout(rest);
		rest = setTimeout(() => {
			walker.removeAttribute('data-walking');
			// The panel follows the page when the selected creature is left behind
			const selected = document.querySelector('[data-selected]');
			const box = selected?.getBoundingClientRect();
			if (box && box.bottom > 130 && box.top < innerHeight) return;
			const next = items.find(
				(item) => item.offsetParent && item.getBoundingClientRect().top > 100,
			);
			next?.dispatchEvent(new MouseEvent('mouseenter'));
		}, 350);
	};
	const measure = () => {
		for (const post of posts) {
			post.hidden = document.getElementById(post.dataset.post).hidden;
		}
		const shown = posts.filter((post) => !post.hidden);
		stops = [[0, 0]];
		shown.forEach((post, index) => {
			const at = (index + 1) / shown.length;
			post.style.setProperty('--at', at);
			const { top } = document
				.getElementById(post.dataset.post)
				.getBoundingClientRect();
			// The last sections may be too short to reach the top of the window
			const missing = shown.length - 1 - index;
			const limit = length() - missing * 40;
			stops.push([
				Math.max(Math.min(top + scrollY - 76, limit), stops.at(-1)[0] + 1),
				at,
			]);
		});
		walk();
	};
	addEventListener('scroll', walk, { passive: true });
	addEventListener('resize', measure);
	addEventListener('load', measure);
	document.addEventListener('list:update', measure);
	measure();
})();
