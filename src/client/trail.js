// Remembers in this browser the stops that the visitor marked as done, and
// shows the next one. Opening a link is not finishing it, so it marks nothing
(() => {
	const one = (selector, from = document) => from.querySelector(selector);
	const all = (selector, from = document) => [
		...from.querySelectorAll(selector),
	];
	const key = `awwwesome:done:${location.pathname.replace(/index\.html$/, '')}`;
	const stops = all('[data-item]');
	const addressOf = (stop) => one('[data-link]', stop).getAttribute('href');
	const isDone = (stop) => done.has(addressOf(stop));
	// An item can be in two groups, but it is a single stop
	const amount = (list) => new Set(list.map((stop) => stop.dataset.item)).size;
	const total = amount(stops);
	let done = new Set();
	try {
		const saved = JSON.parse(localStorage.getItem(key));
		if (Array.isArray(saved)) done = new Set(saved);
	} catch {}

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
		const isStart = finished === 0;
		next = stops.find((stop) => !isDone(stop));

		for (const stop of stops) {
			const isStopDone = isDone(stop);
			stop.toggleAttribute('data-done', isStopDone);
			stop.toggleAttribute('data-current', stop === next);
			one('[data-done-toggle]', stop).setAttribute(
				'aria-pressed',
				String(isStopDone),
			);
		}
		for (const stage of stages) {
			const inside = all('[data-item]', stage);
			const { length } = inside.filter(isDone);
			stage.toggleAttribute('data-complete', length === inside.length);
			for (const count of all('[data-done-in]', stage)) {
				count.textContent = length;
			}
			const place = one(`[data-done-of="${stage.id}"]`);
			if (place) place.textContent = length;
			const ring = one(`[data-ring="${stage.id}"]`);
			ring?.style.setProperty('--part', length / inside.length);
			ring?.toggleAttribute('data-complete', length === inside.length);
			const step = one(`[data-step="${stage.id}"]`);
			step?.toggleAttribute('data-current', stage.contains(next ?? null));
		}

		text('[data-done-total]', finished);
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
		const left = total - finished;
		text(
			'[data-summit-text]',
			next ? `${left} ${left === 1 ? 'stop' : 'stops'} to go` : 'All done!',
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
		try {
			localStorage.setItem(key, JSON.stringify([...done]));
		} catch {}
		show();
	};
	const toggle = (stop) => {
		const address = addressOf(stop);
		if (!done.delete(address)) done.add(address);
		save();
	};

	for (const stop of stops) {
		one('[data-done-toggle]', stop).addEventListener('click', () =>
			toggle(stop),
		);
	}
	one('[data-next-done]').addEventListener('click', () => {
		toggle(next);
		// The card goes away at the end, and the focus would be lost with it
		if (!next) one('[data-restart]').focus();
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
		done = new Set();
		save();
		scrollTo({ top: 0 });
	});
	// The same list in another tab
	addEventListener('storage', (event) => {
		if (event.key !== key) return;
		try {
			done = new Set(JSON.parse(event.newValue) ?? []);
		} catch {}
		show();
	});
	show();
})();
