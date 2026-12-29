import { type ReactNode, useEffect, useId, useState } from 'react';
import { wordmark } from './logo';
import { ListProblem } from './problem';

const LOGO = wordmark('currentColor', [
	'var(--cyan)',
	'var(--pink)',
	'var(--yellow)',
]);

export function Brand() {
	return (
		<a className="brand" href="#/">
			<img src="./icon.svg" alt="awwwesome" width="32" height="32" />
			<svg
				viewBox={`0 0 ${LOGO.width} ${LOGO.height}`}
				shapeRendering="crispEdges"
				aria-hidden="true"
			>
				{LOGO.shapes.map(({ color, path }) => (
					<path key={path} style={{ fill: color }} d={path} />
				))}
			</svg>
		</a>
	);
}

export function ModeToggle() {
	const toggle = () => {
		const root = document.documentElement;
		const isDark = getComputedStyle(root).colorScheme !== 'light';
		root.dataset.mode = isDark ? 'light' : 'dark';
	};
	return (
		<button
			type="button"
			className="icon-button"
			onClick={toggle}
			aria-label="Switch between light and dark"
		>
			<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
				<circle
					cx="8"
					cy="8"
					r="6.25"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.5"
				/>
				<path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor" />
			</svg>
		</button>
	);
}

export function CopyButton({ text }: { text: string }) {
	const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
	useEffect(() => {
		if (state === 'idle') return;
		const timer = setTimeout(() => setState('idle'), 1800);
		return () => clearTimeout(timer);
	}, [state]);
	const copy = () =>
		navigator.clipboard.writeText(text).then(
			() => setState('done'),
			() => setState('failed'),
		);
	return (
		<button type="button" className="button" onClick={copy}>
			{{ idle: 'Copy', done: 'Copied', failed: 'Could not copy' }[state]}
		</button>
	);
}

export function Field({
	label,
	children,
}: {
	label: string;
	children: (id: string) => ReactNode;
}) {
	const id = useId();
	return (
		<div className="field">
			<label htmlFor={id}>{label}</label>
			{children(id)}
		</div>
	);
}

export function Segmented<Value extends string>({
	label,
	options,
	value,
	onChange,
}: {
	label: string;
	options: readonly (readonly [Value, string])[];
	value: NoInfer<Value>;
	onChange(value: Value): void;
}) {
	const name = useId();
	return (
		<fieldset className="field">
			<legend>{label}</legend>
			<div className="segmented">
				{options.map(([option, text]) => (
					<label key={option}>
						<input
							type="radio"
							name={name}
							checked={option === value}
							onChange={() => onChange(option)}
						/>
						<span>{text}</span>
					</label>
				))}
			</div>
		</fieldset>
	);
}

export function Problem({ error }: { error: Error }) {
	return (
		<div className="problem" role="alert">
			{error instanceof ListProblem && <b>{error.title}</b>}
			<p>{error.message}</p>
		</div>
	);
}

const LINKS = [
	['Showcase', '#/showcase'],
	['Example', 'https://awesome-pages.github.io/awesome-list-tools/'],
	[
		'How to publish',
		'https://github.com/awesome-pages/awwwesome/blob/main/docs/publishing.md',
	],
	['GitHub', 'https://github.com/awesome-pages/awwwesome'],
	['Report a problem', 'https://github.com/awesome-pages/awwwesome/issues'],
];

/** The top of the pages that are not the configurator. */
export function Header() {
	return (
		<div className="bar">
			<Brand />
			<nav className="shortcuts" aria-label="Main">
				<a href="#/showcase">Showcase</a>
				<ModeToggle />
			</nav>
		</div>
	);
}

export function Footer() {
	return (
		<footer className="footer">
			<div className="wide">
				<div>
					<Brand />
					<p className="soft">Free and open source, under the MIT license.</p>
				</div>
				<nav aria-label="About">
					{LINKS.map(([label, url]) => (
						<a key={url} href={url}>
							{label}
						</a>
					))}
				</nav>
			</div>
		</footer>
	);
}

/** A window over the page, that does not stop the use of the rest. */
export function Panel({
	title,
	onClose,
	children,
}: {
	title: string;
	onClose(): void;
	children: ReactNode;
}) {
	useEffect(() => {
		const close = (event: KeyboardEvent) => {
			if (event.key === 'Escape') onClose();
		};
		document.addEventListener('keydown', close);
		return () => document.removeEventListener('keydown', close);
	}, [onClose]);
	return (
		<section className="panel file" aria-label={title}>
			<div className="bar">
				<h2>{title}</h2>
				<button
					type="button"
					className="icon-button"
					aria-label="Close"
					onClick={onClose}
				>
					×
				</button>
			</div>
			{children}
		</section>
	);
}
