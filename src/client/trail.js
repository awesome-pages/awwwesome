// Remembers in this browser the stops that the visitor marked as done or
// skipped, and shows the next one. Opening a link is not finishing it, so it
// marks nothing
(() => {
	const one = (selector, from = document) => from.querySelector(selector);
	const all = (selector, from = document) => [
		...from.querySelectorAll(selector),
	];
	const page = location.pathname.replace(/index\.html$/, '');
	const keys = {
		done: `awwwesome:done:${page}`,
		skipped: `awwwesome:skipped:${page}`,
	};
	const stops = all('[data-item]');
	const addressOf = (stop) => one('[data-link]', stop).getAttribute('href');
	const isDone = (stop) => marked.done.has(addressOf(stop));
	const isSkipped = (stop) => marked.skipped.has(addressOf(stop));
	// An item can be in two groups, but it is a single stop
	const amount = (list) => new Set(list.map((stop) => stop.dataset.item)).size;
	const total = amount(stops);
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

	const profile = one('[data-profile]');
	const numbers = profile.dataset.points.split(' ').map(Number);
	const points = numbers.flatMap((x, i) =>
		i % 2 ? [] : [[x, numbers[i + 1]]],
	);
	const stages = all('[data-group]');
	/** Height of the mountain at a distance from the start */
	const heightAt = (x) => {
		const next = Math.max(
			points.findIndex(([distance]) => distance >= x),
			1,
		);
		const [[x1, y1], [x2, y2]] = [points[next - 1], points[next]];
		return y1 + ((x - x1) / (x2 - x1)) * (y2 - y1);
	};
	/** The stages have the same width, whatever the number of stops in them */
	const distanceOf = (stop) => {
		if (!stop) return 100;
		const stage = stop.closest('[data-group]');
		const inside = all('[data-item]', stage);
		const part = inside.indexOf(stop) / inside.length;
		return ((stages.indexOf(stage) + part) / stages.length) * 100;
	};

	const text = (selector, value) => {
		for (const element of all(selector)) element.textContent = value;
	};
	let next;
	const show = () => {
		const finished = amount(stops.filter(isDone));
		const skipped = amount(stops.filter(isSkipped));
		const isStart = finished + skipped === 0;
		next = stops.find((stop) => !isDone(stop) && !isSkipped(stop));

		for (const stop of stops) {
			const isStopDone = isDone(stop);
			stop.toggleAttribute('data-done', isStopDone);
			stop.toggleAttribute('data-skipped', isSkipped(stop));
			const skip = one('[data-skip-toggle]', stop);
			skip.setAttribute('aria-pressed', String(isSkipped(stop)));
			// Drawn by the styles, so that a search for "skip" does not find it
			skip.dataset.label = isSkipped(stop) ? 'Unskip' : 'Skip';
			stop.toggleAttribute('data-current', stop === next);
			one('[data-done-toggle]', stop).setAttribute(
				'aria-pressed',
				String(isStopDone),
			);
		}
		for (const stage of stages) {
			const inside = all('[data-item]', stage);
			const { length } = inside.filter(isDone);
			const isComplete = length === inside.length;
			stage.toggleAttribute('data-complete', isComplete);
			for (const count of all('[data-done-in]', stage)) {
				count.textContent = length;
			}
			const place = one(`[data-done-of="${stage.id}"]`);
			if (place) place.textContent = length;
			const ring = one(`[data-ring="${stage.id}"]`);
			ring?.style.setProperty('--part', length / inside.length);
			ring?.toggleAttribute('data-complete', isComplete);
			const step = one(`[data-step="${stage.id}"]`);
			step?.toggleAttribute('data-current', stage.contains(next ?? null));
		}

		text('[data-done-total]', finished);
		text('[data-show-skipped]', `${skipped} skipped`);
		one('[data-show-skipped]').hidden = skipped === 0;
		const left = total - finished - skipped;
		text('[data-state="all"] b', total);
		text('[data-state="todo"] b', left);
		text('[data-state="done"] b', finished);
		text('[data-state="skipped"] b', skipped);
		one('[data-done-line]').style.width = `${(finished / total) * 100}%`;
		const distance = distanceOf(next);
		profile.style.setProperty('--at', `${distance}%`);
		profile.style.setProperty('--height', `${heightAt(distance)}%`);
		profile.toggleAttribute('data-near-end', distance > 85);
		profile.toggleAttribute('data-near-start', distance < 15);

		one('[data-next]').hidden = !next;
		one('[data-jump]').hidden = !next;
		one('[data-restart]').hidden = isStart;
		one('[data-restart]').textContent = 'Start over';
		one('[data-summit]').toggleAttribute('data-reached', !next);
		text('[data-summit-title]', next ? 'The summit' : 'You reached the summit');
		one('[data-unskip]').hidden = Boolean(next) || skipped === 0;
		const plural = (value) => `${value} ${value === 1 ? 'stop' : 'stops'}`;
		text(
			'[data-summit-text]',
			next
				? `${plural(left)} to go`
				: skipped > 0
					? `${plural(skipped)} skipped on the way`
					: 'All done!',
		);
		if (!next) return text('[data-stage-name]', 'You reached the summit');

		const stage = next.closest('[data-group]');
		const name = one('h2', stage)?.textContent;
		const { number } = one('[data-number]', next).dataset;
		text('[data-stage-name]', name ?? '');
		text('[data-next-label]', isStart ? 'First stop' : 'Next stop');
		text(
			'[data-next-place]',
			`${number} of ${total}${name ? ` · ${name}` : ''}`,
		);
		text('[data-next-title]', next.dataset.name);
		text('[data-next-description]', one('.text', next).textContent);
		text('[data-next-host]', next.dataset.host);
		const go = one('[data-next-link]');
		go.href = addressOf(next);
		go.textContent = isStart ? 'Start' : 'Continue';
		go.setAttribute('aria-label', `${go.textContent}: ${next.dataset.name}`);
	};
	const save = () => {
		one('[data-undo]').replaceChildren();
		for (const [state, key] of Object.entries(keys)) {
			try {
				localStorage.setItem(key, JSON.stringify([...marked[state]]));
			} catch {}
		}
		show();
	};
	const toggle = (stop) => {
		const address = addressOf(stop);
		marked.skipped.delete(address);
		if (!marked.done.delete(address)) marked.done.add(address);
		save();
	};
	const toggleSkip = (stop) => {
		const address = addressOf(stop);
		marked.done.delete(address);
		if (!marked.skipped.delete(address)) marked.skipped.add(address);
		save();
	};
	// The card goes away at the end, and the focus would be lost with it
	const keepFocus = () => {
		if (!next) one('[data-summit] button:not([hidden])').focus();
	};

	for (const stop of stops) {
		one('[data-done-toggle]', stop).addEventListener('click', () =>
			toggle(stop),
		);
		one('[data-skip-toggle]', stop).addEventListener('click', () =>
			toggleSkip(stop),
		);
	}
	one('[data-next-done]').addEventListener('click', () => {
		toggle(next);
		keepFocus();
	});
	one('[data-next-skip]').addEventListener('click', () => {
		const stop = next;
		toggleSkip(stop);
		keepFocus();
		// The stop itself may be far below, where nobody sees that it changed
		const undo = document.createElement('button');
		undo.type = 'button';
		undo.textContent = 'Undo';
		undo.addEventListener('click', () => {
			toggleSkip(stop);
			one('[data-next-skip]').focus();
		});
		one('[data-undo]').append(`Skipped “${stop.dataset.name}”. `, undo);
	});
	// Only the stops in one state. The choice is applied when made: a stop that
	// is marked does not vanish under the pointer
	const states = all('[data-state]');
	const belongs = {
		all: () => true,
		todo: (stop) => !isDone(stop) && !isSkipped(stop),
		done: isDone,
		skipped: isSkipped,
	};
	const choose = (state) => {
		for (const button of states) {
			button.setAttribute(
				'aria-pressed',
				String(button.dataset.state === state),
			);
		}
		for (const stop of stops) {
			stop.toggleAttribute('data-left-out', !belongs[state](stop));
		}
	};
	for (const button of states) {
		button.addEventListener('click', () => {
			choose(button.dataset.state);
			one('[data-search]').dispatchEvent(new Event('input'));
		});
	}
	one('[data-clear]').addEventListener('click', () => choose('all'));
	one('[data-show-skipped]').addEventListener('click', () => {
		// Whatever is in the search could hide them
		one('[data-clear]').click();
		const button = one('[data-state="skipped"]');
		button.click();
		button.focus({ preventScroll: true });
		one('.tools').scrollIntoView();
	});
	one('[data-unskip]').addEventListener('click', () => {
		marked.skipped.clear();
		save();
		one('[data-jump]').click();
	});
	one('[data-jump]').addEventListener('click', () => {
		// A search may be hiding it
		if (next.hidden) one('[data-clear]').click();
		next.scrollIntoView({ block: 'center' });
		one('[data-link]', next).focus({ preventScroll: true });
	});
	// Asks before, in the same button: there is no way back
	one('[data-restart]').addEventListener('click', ({ currentTarget }) => {
		const question = 'Clear your progress?';
		if (currentTarget.textContent !== question) {
			currentTarget.textContent = question;
			return;
		}
		marked.done.clear();
		marked.skipped.clear();
		save();
		scrollTo({ top: 0 });
	});
	// The same list in another tab
	addEventListener('storage', (event) => {
		// Without a key, everything was cleared
		if (event.key && !Object.values(keys).includes(event.key)) return;
		read();
		show();
	});
	show();
})();
