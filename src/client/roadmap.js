// Opens and closes the sections and the boxes of the diagram, and shows the
// details of the chosen link beside it. Without this, everything is open and
// the links just work
(() => {
	const one = (selector, from = document) => from.querySelector(selector);
	const all = (selector, from = document) => [
		...from.querySelectorAll(selector),
	];
	const diagram = one('[data-diagram]');
	const panel = one('[data-panel]');
	const sections = all('[data-section]');
	const isNarrow = () => !matchMedia('(min-width: 60rem)').matches;
	let chosen;

	progress.onChange(() => {
		for (const stop of progress.stops) {
			const state = progress.stateOf(stop);
			stop.dataset.progress = state;
			one('[data-done-toggle]', stop).setAttribute(
				'aria-pressed',
				String(state === 'done'),
			);
		}
		for (const section of sections) {
			const inside = all('[data-item]', section);
			const part = (state) =>
				inside.filter((stop) => progress.stateOf(stop) === state).length;
			one('[data-done-in]', section).textContent = part('done');
			for (const line of [section, one(`[data-bar="${section.id}"]`)]) {
				line.style.setProperty('--done', part('done') / inside.length);
				line.style.setProperty('--skipped', part('skipped') / inside.length);
			}
		}
		one('[data-done-total]').textContent = progress.amountOf('done');
		for (const button of all('[data-set]')) {
			button.setAttribute(
				'aria-pressed',
				String(
					Boolean(chosen) && button.dataset.set === progress.stateOf(chosen),
				),
			);
		}
	});

	// Sections. On a small screen only the first one starts open, so that the
	// whole subject fits in it
	const fold = one('[data-fold]');
	const isOpen = (section) => !section.hasAttribute('data-closed');
	const open = (section, value) => {
		section.toggleAttribute('data-closed', !value);
		one('[data-node]', section).setAttribute('aria-expanded', String(value));
		if (fold) {
			fold.textContent = sections.some(isOpen) ? 'Close all' : 'Open all';
		}
	};
	const asked = () => sections.find(({ id }) => `#${id}` === location.hash);
	for (const [index, section] of sections.entries()) {
		open(section, !isNarrow() || index === 0 || section === asked());
		one('[data-node]', section).addEventListener('click', () => {
			// During a search everything found is open, and there is nothing to close
			if (diagram.hasAttribute('data-filtering')) return;
			open(section, !isOpen(section));
		});
	}
	addEventListener('hashchange', () => asked() && open(asked(), true));
	fold?.addEventListener('click', () => {
		const value = !sections.some(isOpen);
		for (const section of sections) open(section, value);
	});

	// Boxes with many links
	for (const button of all('[data-more]')) {
		const branch = button.closest('[data-branch]');
		const { label } = button.dataset;
		button.textContent = label;
		button.addEventListener('click', () => {
			const isWhole = branch.toggleAttribute('data-whole');
			button.textContent = isWhole ? 'Show fewer' : label;
			button.setAttribute('aria-expanded', String(isWhole));
			if (!isWhole) branch.scrollIntoView({ block: 'nearest' });
		});
	}

	// Details of a link
	const close = () => {
		chosen?.removeAttribute('data-chosen');
		chosen = undefined;
		panel.hidden = true;
	};
	const choose = (stop) => {
		close();
		chosen = stop;
		stop.setAttribute('data-chosen', '');
		const names = [
			one('.node-title', stop.closest('[data-section]')),
			one('h3', stop.closest('[data-branch]'))?.firstChild,
		];
		one('[data-panel-path]').textContent = names
			.flatMap((name) => (name ? [name.textContent.trim()] : []))
			.join(' / ');
		one('[data-panel-title]').textContent = stop.dataset.name;
		one('[data-panel-text]').replaceChildren(
			...one('.text', stop).cloneNode(true).childNodes,
		);
		one('[data-panel-host]').textContent = stop.dataset.host;
		one('[data-panel-link]').href = progress.addressOf(stop);
		for (const button of all('[data-set]')) {
			button.setAttribute(
				'aria-pressed',
				String(button.dataset.set === progress.stateOf(stop)),
			);
		}
		// On the other side of the trunk, at the height of the link: near it, and
		// never over it. On a small screen it is at the bottom
		const { left, top } = stop.getBoundingClientRect();
		panel.toggleAttribute('data-at-left', left > innerWidth / 2);
		panel.hidden = false;
		const last = innerHeight - panel.offsetHeight - 16;
		panel.style.setProperty(
			'--top',
			`${Math.max(16, Math.min(top - 16, last))}px`,
		);
		if (isNarrow()) stop.scrollIntoView({ block: 'start' });
		one('[data-panel-title]').focus({ preventScroll: true });
	};
	for (const stop of progress.stops) {
		one('[data-done-toggle]', stop).addEventListener('click', () =>
			progress.toggle(stop, 'done'),
		);
		one('[data-link]', stop).addEventListener('click', (event) => {
			// The keys that open a link in another tab still do it
			if (event.metaKey || event.ctrlKey || event.shiftKey) return;
			event.preventDefault();
			if (stop === chosen) close();
			else choose(stop);
		});
	}
	for (const button of all('[data-set]')) {
		button.addEventListener('click', () =>
			progress.set(chosen, button.dataset.set),
		);
	}
	const leave = () => {
		const stop = chosen;
		close();
		one('[data-link]', stop).focus({ preventScroll: true });
	};
	one('[data-panel-close]').addEventListener('click', leave);
	document.addEventListener('keydown', (event) => {
		if (event.key === 'Escape' && chosen && !one('dialog[open]')) leave();
	});

	document.addEventListener('list:update', () => {
		diagram.toggleAttribute(
			'data-filtering',
			progress.stops.some((stop) => stop.hidden),
		);
		if (chosen?.hidden) close();
	});
})();
