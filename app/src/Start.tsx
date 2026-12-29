import { type DragEvent, type FormEvent, useState } from 'react';
import { themes } from '../../src';
import { type Collection, readBookmarks } from './bookmarks';
import { Brand, Footer, ModeToggle, Problem } from './parts';

export const titleOf = (name: string) => name[0]?.toUpperCase() + name.slice(1);

export function Start({
	onAddress,
	onBookmarks,
}: {
	onAddress(input: string): Promise<void>;
	onBookmarks(collection: Collection): void;
}) {
	const [address, setAddress] = useState('');
	const [isLoading, setIsLoading] = useState(false);
	const [isOver, setIsOver] = useState(false);
	const [problem, setProblem] = useState<{ of: string; error: Error }>();

	const load = async (event: FormEvent) => {
		event.preventDefault();
		setIsLoading(true);
		setProblem(undefined);
		try {
			await onAddress(address);
		} catch (error) {
			setProblem({ of: 'address', error: error as Error });
		}
		setIsLoading(false);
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
			setProblem({
				of: 'bookmarks',
				error: new Error(
					`${(error as Error).message} Export it from your browser as HTML and try again.`,
				),
			});
		}
	};

	const drop = (event: DragEvent) => {
		event.preventDefault();
		setIsOver(false);
		open(event.dataTransfer.files[0]);
	};

	const message = (of: string) =>
		problem?.of === of && <Problem error={problem.error} />;

	return (
		<>
			<header className="hero">
				<div className="wide">
					<div className="bar">
						<Brand />
						<ModeToggle />
					</div>
					<h1>Turn an awesome list into a website</h1>
					<p>Pick a theme, adjust it and publish it with GitHub Pages.</p>
				</div>
			</header>
			<main className="wide start">
				<div className="ways">
					<form className="panel" onSubmit={load}>
						<h2>
							<label htmlFor="address">From a list you have</label>
						</h2>
						<input
							id="address"
							className="input mono"
							value={address}
							onChange={(event) => setAddress(event.target.value)}
							placeholder="github.com/awesome-pages/awesome-list-tools"
							autoCapitalize="off"
							autoComplete="off"
							spellCheck={false}
							required
						/>
						{message('address')}
						<div className="bar end">
							<span className="soft">A repository, a folder or a .md file</span>
							<button
								type="submit"
								className="button primary"
								disabled={isLoading}
							>
								{isLoading ? 'Loading…' : 'Load list'}
							</button>
						</div>
					</form>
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
						{message('bookmarks')}
						<p className="soft">
							The file is read in your browser and never uploaded.
						</p>
					</section>
				</div>
				<section>
					<h2>{themes.length} themes, any list</h2>
					<ul className="gallery">
						{themes.map(({ name, description }) => (
							<li key={name}>
								<img
									src={`./themes/${name}.jpg`}
									alt=""
									width="640"
									height="400"
								/>
								<h3>{titleOf(name)}</h3>
								<p className="soft">{description}</p>
							</li>
						))}
					</ul>
				</section>
			</main>
			<Footer />
		</>
	);
}
