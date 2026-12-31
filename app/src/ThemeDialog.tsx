import { type ReactNode, useEffect, useRef, useState } from 'react';
import { themes } from '../../src';
import { entriesOf, type Shelf, shelvesFor } from './library';
import { titleOf } from './Start';
import type { Suggestion } from './suggest';
import { Picture } from './ThemePicker';

/** All the themes, with the list in the chosen one before it is used. */
export function ThemeDialog({
	value,
	suggestions,
	preview,
	onUse,
	onClose,
}: {
	value: string;
	suggestions: Suggestion[];
	preview(theme: string): ReactNode;
	onUse(theme: string): void;
	onClose(): void;
}) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [chosen, setChosen] = useState(value);
	const [shelf, setShelf] = useState<Shelf>('suggested');
	const [search, setSearch] = useState('');
	/** Small screens show the themes or the preview, one at a time */
	const [view, setView] = useState<'themes' | 'preview'>('themes');
	const entries = entriesOf(shelf, suggestions, search);

	useEffect(() => {
		dialog.current?.showModal();
		// Not the search, which would open the keyboard of a phone, nor a card
		// that is not the chosen one, as the focus would make it look so
		(
			dialog.current?.querySelector<HTMLElement>('.themes :checked') ??
			dialog.current?.querySelector<HTMLElement>('nav [aria-pressed="true"]')
		)?.focus({ focusVisible: false } as FocusOptions);
	}, []);

	const close = () => dialog.current?.close();
	const use = (theme: string) => {
		onUse(theme);
		close();
	};

	return (
		// biome-ignore lint/a11y/useKeyWithClickEvents: Esc already closes it
		<dialog
			ref={dialog}
			className="theme-dialog"
			aria-labelledby="theme-dialog-title"
			onClose={onClose}
			onClick={(event) => {
				if (event.target === event.currentTarget) close();
			}}
		>
			<form
				data-view={view}
				onSubmit={(event) => {
					event.preventDefault();
					use(chosen);
				}}
			>
				<header>
					<h2 id="theme-dialog-title">Choose a theme</h2>
					<input
						className="input"
						type="search"
						value={search}
						placeholder={`Search ${themes.length} themes`}
						aria-label="Search themes"
						onChange={(event) => {
							setSearch(event.target.value);
							if (event.target.value) setShelf('all');
							setView('themes');
						}}
						onKeyDown={(event) => {
							// It is a search, and not yet the choice of a theme
							if (event.key === 'Enter') event.preventDefault();
						}}
					/>
					<button
						type="button"
						className="icon-button"
						aria-label="Close"
						onClick={close}
					>
						×
					</button>
				</header>
				<nav aria-label="Kinds of themes">
					{shelvesFor(suggestions).map(({ shelf: name, label, amount }) => (
						<button
							key={name}
							type="button"
							aria-pressed={name === shelf}
							onClick={() => {
								setShelf(name);
								setSearch('');
								setView('themes');
							}}
						>
							{label} <span>{amount}</span>
						</button>
					))}
				</nav>
				<div className="shelf">
					<fieldset>
						<legend className="hidden">Theme</legend>
						<div className="themes">
							{entries.map(({ name, about }) => (
								<label key={name} onDoubleClick={() => use(name)}>
									<input
										type="radio"
										name="theme"
										checked={name === chosen}
										onChange={() => setChosen(name)}
									/>
									<Picture name={name} />
									<span>
										<b>{titleOf(name)}</b>
										<span className="soft">{about}</span>
									</span>
								</label>
							))}
						</div>
					</fieldset>
					<p className="soft" aria-live="polite">
						{entries.length === 0 && 'No theme like this. Try another word.'}
					</p>
				</div>
				<div className="trial">
					<h3>Your list in {titleOf(chosen)}</h3>
					{preview(chosen)}
				</div>
				<footer>
					<p className="soft">Colors and fonts can be changed later.</p>
					<button
						type="button"
						className="button only-small"
						onClick={() => setView(view === 'themes' ? 'preview' : 'themes')}
					>
						{view === 'themes' ? 'Preview' : 'Back to themes'}
					</button>
					<button type="button" className="button only-large" onClick={close}>
						Cancel
					</button>
					<button type="submit" className="button primary">
						Use this theme
					</button>
				</footer>
			</form>
		</dialog>
	);
}
