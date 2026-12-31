// What the visitor marked as done or skipped, kept in this browser. Themes with
// progress put this before their own script. Two of them on the same address
// share it, so changing the theme of a site loses nothing
// biome-ignore lint/correctness/noUnusedVariables: used by the script after it
const progress = (() => {
	const one = (selector) => document.querySelector(selector);
	const all = (selector) => [...document.querySelectorAll(selector)];
	const page = location.pathname.replace(/index\.html$/, '');
	const keys = {
		done: `awwwesome:done:${page}`,
		skipped: `awwwesome:skipped:${page}`,
	};
	const marked = { done: new Set(), skipped: new Set() };
	const read = () => {
		for (const [state, key] of Object.entries(keys)) {
			try {
				const saved = JSON.parse(localStorage.getItem(key));
				marked[state] = new Set(Array.isArray(saved) ? saved : []);
			} catch {}
		}
	};
	read();

	const stops = all('[data-item]');
	const addressOf = (stop) =>
		stop.querySelector('[data-link]').getAttribute('href');
	const stateOf = (stop) => {
		const address = addressOf(stop);
		if (marked.done.has(address)) return 'done';
		return marked.skipped.has(address) ? 'skipped' : 'todo';
	};
	// An item can be in two groups, but it is a single stop
	const amountOf = (state) =>
		new Set(
			stops
				.filter((stop) => state === 'all' || stateOf(stop) === state)
				.map((stop) => stop.dataset.item),
		).size;

	const filters = all('[data-state]');
	const restart = one('[data-restart]');
	const restartLabel = restart.textContent;
	let draw = () => {};
	const show = () => {
		for (const button of filters) {
			button.querySelector('b').textContent = amountOf(button.dataset.state);
		}
		restart.hidden = amountOf('todo') === amountOf('all');
		restart.textContent = restartLabel;
		draw();
	};
	const save = () => {
		for (const [state, key] of Object.entries(keys)) {
			try {
				localStorage.setItem(key, JSON.stringify([...marked[state]]));
			} catch {}
		}
		show();
	};
	const set = (stop, state) => {
		const address = addressOf(stop);
		marked.done.delete(address);
		marked.skipped.delete(address);
		marked[state]?.add(address);
		save();
	};
	const clear = (...states) => {
		for (const state of states) marked[state].clear();
		save();
	};

	// Only the stops in one state. The choice is applied when made: a stop that
	// is marked does not vanish under the pointer
	const choose = (state) => {
		for (const button of filters) {
			button.setAttribute(
				'aria-pressed',
				String(button.dataset.state === state),
			);
		}
		for (const stop of stops) {
			stop.toggleAttribute(
				'data-left-out',
				state !== 'all' && stateOf(stop) !== state,
			);
		}
	};
	for (const button of filters) {
		button.addEventListener('click', () => {
			choose(button.dataset.state);
			one('[data-search]').dispatchEvent(new Event('input'));
		});
	}
	one('[data-clear]').addEventListener('click', () => choose('all'));
	// Asks before, in the same button: there is no way back
	restart.addEventListener('click', () => {
		const question = 'Clear your progress?';
		if (restart.textContent !== question) {
			restart.textContent = question;
			return;
		}
		clear('done', 'skipped');
		scrollTo({ top: 0 });
	});
	// The same list in another tab
	addEventListener('storage', (event) => {
		// Without a key, everything was cleared
		if (event.key && !Object.values(keys).includes(event.key)) return;
		read();
		show();
	});

	return {
		stops,
		addressOf,
		stateOf,
		amountOf,
		set,
		/** Changes to a state or, when it is already in it, back to do */
		toggle: (stop, state) =>
			set(stop, stateOf(stop) === state ? 'todo' : state),
		clear,
		/** Draws now and after each change */
		onChange: (listener) => {
			draw = listener;
			show();
		},
	};
})();
