import { useState } from 'react';
import { themes, USES, type Use } from '../../src';
import { titleOf } from './Start';
import type { Suggestion } from './suggest';

const LABELS: Record<Use, string> = {
	learn: 'To learn',
	tools: 'Tools',
	long: 'Long lists',
	read: 'To read',
	fun: 'Fun',
	few: 'Few links',
};

const Picture = ({ name }: { name: string }) => (
	<img src={`./themes/${name}.jpg`} alt="" width="640" height="400" />
);

export function ThemePicker({
	value,
	suggestions,
	onChange,
	onMore,
}: {
	value: string;
	suggestions: Suggestion[];
	onChange(theme: string): void;
	/** Leads to the settings of the theme, which are below all the themes */
	onMore(): void;
}) {
	const [use, setUse] = useState<Use | null>(null);
	const [search, setSearch] = useState('');
	const words = search.toLowerCase().split(/\s+/).filter(Boolean);
	const found = themes.filter(
		({ name, description, uses }) =>
			(!use || uses.includes(use)) &&
			words.every((word) =>
				`${name} ${description}`.toLowerCase().includes(word),
			),
	);
	const options: [Use | null, string, number][] = [
		[null, 'All', themes.length],
		...USES.map((name): [Use, string, number] => [
			name,
			LABELS[name],
			themes.filter(({ uses }) => uses.includes(name)).length,
		]),
	];

	return (
		<section className="group picker-of-themes" aria-label="Theme">
			<fieldset>
				<legend>Suggested for your list</legend>
				<div className="suggestions">
					{suggestions.map(({ theme, reason }) => (
						<label key={theme}>
							<input
								type="radio"
								name="suggestion"
								checked={theme === value}
								onChange={() => onChange(theme)}
							/>
							<Picture name={theme} />
							<span>
								<b>{titleOf(theme)}</b>
								<span className="soft">{reason}</span>
							</span>
						</label>
					))}
				</div>
			</fieldset>
			<fieldset className="stack">
				<legend>All themes</legend>
				<input
					className="input"
					type="search"
					value={search}
					placeholder="Find a theme"
					aria-label="Find a theme"
					onChange={(event) => setSearch(event.target.value)}
				/>
				<div className="uses">
					{options.map(([name, label, amount]) => (
						<button
							key={label}
							type="button"
							aria-pressed={name === use}
							onClick={() => setUse(name)}
						>
							{label} <span>{amount}</span>
						</button>
					))}
				</div>
				<div className="themes">
					{found.map(({ name, description }) => (
						<label key={name}>
							<input
								type="radio"
								name="theme"
								checked={name === value}
								onChange={() => onChange(name)}
							/>
							<Picture name={name} />
							<span>
								<b>{titleOf(name)}</b>
								<span className="soft">{description}</span>
							</span>
						</label>
					))}
				</div>
				<p className="soft" aria-live="polite">
					{found.length === 0 && 'No theme like this. Try another word or use.'}
				</p>
			</fieldset>
			<button type="button" className="button more" onClick={onMore}>
				Color, font and more <span aria-hidden="true">↓</span>
			</button>
		</section>
	);
}
