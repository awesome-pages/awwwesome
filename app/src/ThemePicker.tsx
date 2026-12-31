import { titleOf } from './Start';
import type { Suggestion } from './suggest';

export const Picture = ({ name }: { name: string }) => (
	<img src={`./themes/${name}.jpg`} alt="" width="640" height="400" />
);

/** The theme in use and the suggested ones. The others are in the dialog. */
export function ThemePicker({
	value,
	description,
	suggestions,
	onChange,
	onBrowse,
}: {
	value: string;
	description: string;
	suggestions: Suggestion[];
	onChange(theme: string): void;
	onBrowse(): void;
}) {
	return (
		<section className="group picker-of-themes" aria-label="Theme">
			<div>
				<h2>Theme</h2>
				<div className="current-theme">
					<Picture name={value} />
					<div>
						<b>{titleOf(value)}</b>
						<p className="soft">{description}</p>
					</div>
					<button type="button" className="button" onClick={onBrowse}>
						Change theme
					</button>
				</div>
			</div>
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
		</section>
	);
}
