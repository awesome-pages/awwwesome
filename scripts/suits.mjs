// Tells what the "suits" of a theme do to the suggestions, with real lists, to
// choose its words and its scores: node scripts/suits.mjs [theme]
// Without a theme, it shows how often each one is suggested.
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

/** Lists to read, to tell if the theme really suits them */
const SAMPLE = 40;

const lists = readFileSync(new URL('lists.jsonl', import.meta.url), 'utf8')
	.trim()
	.split('\n')
	.map((line) => JSON.parse(line));
const share = (amount) => `${((amount / lists.length) * 100).toFixed(1)}%`;
const tally = (names) => {
	const amounts = new Map();
	for (const name of names) amounts.set(name, (amounts.get(name) ?? 0) + 1);
	return [...amounts].sort(([, one], [, other]) => other - one);
};
const table = (rows) => rows.map(([name, amount]) => `${name} ${amount}`);

const [wanted] = process.argv.slice(2);
// The same code of the configurator, so that the numbers are what it does
const vite = await createServer({
	root: 'app',
	server: { middlewareMode: true, hmr: false, ws: false },
	appType: 'custom',
	logLevel: 'error',
});
try {
	const { suggestFor } = await vite.ssrLoadModule('/src/suggest.ts');
	const { themes } = await vite.ssrLoadModule('/../src/index.ts');
	const names = (suggestions) => suggestions.map(({ theme }) => theme);
	const all = lists.map(({ list: _, ...facts }) => facts);
	const found = all.map((facts) => names(suggestFor(facts)));

	if (!wanted) {
		const first = new Map(tally(found.map(([name]) => name)));
		const among = new Map(tally(found.flat()));
		console.log(
			`${lists.length} lists. First suggestion, and among the three:`,
		);
		for (const { name, suits } of themes) {
			const amounts = `${share(first.get(name) ?? 0)}, ${share(among.get(name) ?? 0)}`;
			console.log(
				`  ${name}: ${suits.length > 0 ? amounts : 'never suggested'}`,
			);
		}
	} else {
		const theme = themes.find(({ name }) => name === wanted);
		if (!theme) {
			const known = themes.map(({ name }) => name).join(', ');
			throw new Error(`There is no theme "${wanted}". Use ${known}`);
		}
		const others = themes.filter((other) => other !== theme);
		const without = all.map((facts) => names(suggestFor(facts, others)));
		// "Awesome" is not in the title that a theme gets
		const seen = all.map((facts) => ({
			...facts,
			title: facts.title.replace(/\bawesome\b/gi, ' '),
		}));

		console.log(`${wanted}, in ${lists.length} lists`);
		for (const { by, score, when } of theme.suits) {
			const amount = seen.filter((facts) => when(facts)).length;
			console.log(
				`  by ${by}, score ${score}: suits ${amount} (${share(amount)})`,
			);
		}
		const isFirst = found.map(([name]) => name === wanted);
		const first = isFirst.filter(Boolean).length;
		const among = found.filter((three) => three.includes(wanted)).length;
		console.log(
			`  first suggestion of ${first} (${share(first)}), among the three of ${among} (${share(among)})`,
		);

		const taken = tally(
			without.filter((_, i) => isFirst[i]).map(([name]) => name),
		);
		console.log('\nWithout it, the first suggestion of those lists would be:');
		console.log(`  ${table(taken).join(', ') || 'none'}`);

		// Where what the list is about, or needs, was not enough to come first
		const strong = theme.suits.filter(({ by }) => by !== 'shape');
		const lost = found.filter(
			([name], i) =>
				name !== wanted && strong.some(({ when }) => when(seen[i])),
		);
		console.log('\nIt suits by subject or need, but comes after:');
		console.log(
			`  ${table(tally(lost.map(([name]) => name))).join(', ') || 'none'}`,
		);

		const firsts = lists.filter((_, i) => isFirst[i]);
		const step = Math.max(1, Math.ceil(firsts.length / SAMPLE));
		console.log(
			`\n${Math.min(SAMPLE, firsts.length)} of the lists where it comes first. Does it suit them?`,
		);
		for (const { list, title, description, links } of firsts.filter(
			(_, i) => i % step === 0,
		)) {
			const text = description.replace(/\s+/g, ' ').slice(0, 70);
			console.log(
				`  ${list} (${links}): ${title.slice(0, 50)}${text && ` — ${text}`}`,
			);
		}
	}
} catch (error) {
	console.error(error.message);
	process.exitCode = 1;
} finally {
	await vite.close();
}
