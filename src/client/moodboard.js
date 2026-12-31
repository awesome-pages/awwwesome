// The size of the pictures, and the viewer that opens from any of them.
(() => {
	const one = (selector, from = document) => from.querySelector(selector);
	const all = (selector, from = document) => [
		...from.querySelectorAll(selector),
	];
	const wall = one('[data-wall]');

	const KEY = 'awwwesome:picture-size';
	const sizes = all('[data-size-of]');
	const resize = (size) => {
		wall.dataset.size = size;
		for (const button of sizes) {
			const isChosen = button.dataset.sizeOf === size;
			button.setAttribute('aria-pressed', String(isChosen));
		}
	};
	try {
		const saved = localStorage.getItem(KEY);
		if (sizes.some(({ dataset }) => dataset.sizeOf === saved)) resize(saved);
	} catch {}
	for (const button of sizes) {
		button.addEventListener('click', () => {
			resize(button.dataset.sizeOf);
			try {
				localStorage.setItem(KEY, button.dataset.sizeOf);
			} catch {}
		});
	}

	const viewer = one('[data-viewer]');
	const strip = one('[data-strip]');
	const parts = Object.fromEntries(
		['section', 'place', 'name', 'host', 'text', 'link', 'copy'].map((name) => [
			name,
			one(`[data-viewer-${name}]`),
		]),
	);
	const isShown = (item) => !item.closest('[hidden]');
	const shownIn = (place) => all('[data-item]', place).filter(isShown);
	const pictureOf = (item) => {
		const picture = one('[data-view]', item).firstElementChild.cloneNode(true);
		// It is in front of the visitor, so there is nothing to wait for
		picture.removeAttribute('loading');
		return picture;
	};
	let current;
	let group;

	function show(item) {
		current = item;
		const section = item.closest('[data-group]');
		const items = shownIn(section);
		if (section !== group) {
			group = section;
			strip.replaceChildren(
				...items.map((other) => {
					const entry = document.createElement('li');
					const button = document.createElement('button');
					button.type = 'button';
					button.setAttribute('aria-label', other.dataset.name);
					button.append(pictureOf(other));
					button.addEventListener('click', () => show(other));
					entry.append(button);
					return entry;
				}),
			);
			strip.hidden = items.length < 2;
		}
		const place = items.indexOf(item);
		all('button', strip).forEach((button, index) => {
			if (index === place) {
				button.setAttribute('aria-current', 'true');
				// Not scrollIntoView, which would also move the page behind
				strip.scrollLeft =
					button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2;
			} else button.removeAttribute('aria-current');
		});

		// The section has the color of the posters
		viewer.style.cssText = item.closest('[style*="--hue"]').style.cssText;
		one('[data-shown]').replaceChildren(pictureOf(item));
		const title = one('h2, h3', section)?.firstChild.textContent.trim() ?? '';
		parts.section.textContent = title;
		parts.place.textContent = `${place + 1} of ${items.length}`;
		parts.name.textContent = item.dataset.name;
		parts.host.textContent = item.dataset.host;
		parts.text.replaceChildren(
			...all(':scope > .text, :scope > .markers', item).map((part) =>
				part.cloneNode(true),
			),
		);
		parts.link.href = one('[data-link]', item).href;
		parts.copy.textContent = 'Copy link';
		const everyone = shownIn(wall);
		const index = everyone.indexOf(item);
		one('[data-previous]').disabled = index === 0;
		one('[data-next]').disabled = index === everyone.length - 1;
	}

	const move = (step) => {
		const everyone = shownIn(wall);
		const next = everyone[everyone.indexOf(current) + step];
		if (next) show(next);
	};

	for (const button of all('[data-view]', wall)) {
		button.addEventListener('click', () => {
			// The filters may have changed since the last time
			group = undefined;
			viewer.showModal();
			show(button.closest('[data-item]'));
			parts.name.focus();
		});
	}
	one('[data-previous]').addEventListener('click', () => move(-1));
	one('[data-next]').addEventListener('click', () => move(1));
	one('[data-close]').addEventListener('click', () => viewer.close());
	viewer.addEventListener('click', ({ target }) => {
		if (target === viewer || target.matches('.stage, [data-shown]')) {
			viewer.close();
		}
	});
	viewer.addEventListener('keydown', (event) => {
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		if (event.key === 'ArrowRight') move(1);
		else if (event.key === 'ArrowLeft') move(-1);
		else return;
		event.preventDefault();
	});
	// Back to the last one seen, and not to the one that opened the viewer
	viewer.addEventListener('close', () => {
		const button = one('[data-view]', current);
		button.focus({ preventScroll: true });
		button.scrollIntoView({ block: 'nearest' });
	});
	parts.copy.addEventListener('click', async () => {
		try {
			await navigator.clipboard.writeText(parts.link.href);
			parts.copy.textContent = 'Copied';
		} catch {}
	});
})();
