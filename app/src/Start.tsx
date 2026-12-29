import { type DragEvent, useRef, useState } from 'react';
import { themes } from '../../src';
import { AddressForm } from './AddressForm';
import { type Collection, readBookmarks } from './bookmarks';
import { Footer, Header, Problem } from './parts';

export const titleOf = (name: string) => name[0]?.toUpperCase() + name.slice(1);

export function Start({
	theme,
	onTheme,
	onAddress,
	onBookmarks,
}: {
	theme: string | null;
	onTheme(theme: string | null): void;
	onAddress(input: string): Promise<void>;
	onBookmarks(collection: Collection): void;
}) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [address, setAddress] = useState('');
	const [isOver, setIsOver] = useState(false);
	const [problem, setProblem] = useState<Error>();

	const choose = (name: string) => {
		if (address.trim()) return onTheme(name === theme ? null : name);
		// A theme does nothing without a list, so this is what comes next
		onTheme(name);
		dialog.current?.showModal();
	};

	const open = async (file: File | undefined) => {
		if (!file) return;
		setProblem(undefined);
		try {
			const collection = readBookmarks(await file.text());
			if (collection.links.length === 0) {
				throw new Error('There are no links in this file.');
			}
			onBookmarks(collection);
		} catch (error) {
			setProblem(
				new Error(
					`${(error as Error).message} Export it from your browser as HTML and try again.`,
				),
			);
		}
	};

	const drop = (event: DragEvent) => {
		event.preventDefault();
		setIsOver(false);
		open(event.dataTransfer.files[0]);
	};

	return (
		<>
			<header className="hero">
				<div className="wide">
					<Header />
					<h1>Turn an awesome list into a website</h1>
					<p>Pick a theme, adjust it and publish it with GitHub Pages.</p>
				</div>
			</header>
			<main className="wide start">
				<div className="ways">
					<AddressForm
						title="From a list you have"
						button="Load list"
						hint={
							theme
								? `With the ${titleOf(theme)} theme`
								: 'A repository, a folder or a .md file'
						}
						address={address}
						onChange={setAddress}
						onAddress={onAddress}
					/>
					<section className="panel">
						<h2>From your bookmarks</h2>
						<label
							className="drop"
							data-over={isOver || undefined}
							onDragOver={(event) => {
								event.preventDefault();
								setIsOver(true);
							}}
							onDragLeave={() => setIsOver(false)}
							onDrop={drop}
						>
							<input
								type="file"
								accept=".html,.htm,text/html"
								onChange={(event) => {
									open(event.target.files?.[0]);
									event.target.value = '';
								}}
							/>
							<span>
								Drop bookmarks.html here or <b>choose a file</b>
							</span>
						</label>
						{problem && <Problem error={problem} />}
						<p className="soft">
							The file is read in your browser and never uploaded.
						</p>
					</section>
				</div>
				<section>
					<div className="bar">
						<h2>{themes.length} themes, any list</h2>
						<a href="#/showcase">See them with real lists</a>
					</div>
					<ul className="gallery">
						{themes.map(({ name, description }) => (
							<li key={name}>
								<button
									type="button"
									aria-pressed={name === theme}
									aria-labelledby={`theme-${name}`}
									onClick={() => choose(name)}
								>
									<img
										src={`./themes/${name}.jpg`}
										alt=""
										width="640"
										height="400"
									/>
								</button>
								<h3 id={`theme-${name}`}>{titleOf(name)}</h3>
								<p className="soft">{description}</p>
							</li>
						))}
					</ul>
				</section>
				{/* biome-ignore lint/a11y/useKeyWithClickEvents: Escape already closes it */}
				<dialog
					ref={dialog}
					aria-label="Address of your list"
					onClick={({ target, currentTarget }) => {
						if (target === currentTarget) currentTarget.close();
					}}
				>
					<AddressForm
						title="Which list is it for?"
						button="Load list"
						hint={`With the ${titleOf(theme ?? 'classic')} theme`}
						address={address}
						onChange={setAddress}
						onAddress={onAddress}
					/>
					<button
						type="button"
						className="icon-button"
						aria-label="Close"
						onClick={() => dialog.current?.close()}
					>
						×
					</button>
				</dialog>
			</main>
			<Footer />
		</>
	);
}
