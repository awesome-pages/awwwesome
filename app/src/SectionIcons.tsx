import { useEffect, useId, useState } from 'react';
import {
	COMMON_ICONS,
	chosenIcon,
	hasIcon,
	type Icons,
	loadIcons,
	NO_ICON,
	shapesOf,
	suggestIcon,
} from '../../src';

const MAX_RESULTS = 60;

type Tags = Record<string, string[]>;

/** Names that have what was typed come before the ones that only mean it. */
export function searchIcons(text: string, icons: Icons, tags: Tags): string[] {
	const words = text.toLowerCase().split(/\s+/).filter(Boolean);
	if (words.length === 0) return COMMON_ICONS;
	const rank = (name: string) => {
		const [first = ''] = words;
		if (name === words.join('-')) return 0;
		if (words.every((word) => name.includes(word))) {
			return name.startsWith(first) ? 1 : 2;
		}
		const meanings = [name, ...(tags[name] ?? [])];
		return words.every((word) => meanings.some((m) => m.startsWith(word)))
			? 3
			: 4;
	};
	// Former names have no tags, and would repeat the same drawings
	return Object.keys(icons)
		.filter((name) => name in tags)
		.map((name) => ({ name, rank: rank(name) }))
		.filter(({ rank }) => rank < 4)
		.sort((a, b) => a.rank - b.rank)
		.slice(0, MAX_RESULTS)
		.map(({ name }) => name);
}

function Drawing({ icons, name }: { icons: Icons; name: string }) {
	return (
		<svg
			viewBox="0 0 24 24"
			width="20"
			height="20"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			// biome-ignore lint/security/noDangerouslySetInnerHtml: shapes of the library
			dangerouslySetInnerHTML={{ __html: shapesOf(icons, name).value }}
		/>
	);
}

/** An icon for each section. The ones that nobody chose are suggested. */
export function SectionIcons({
	sections,
	value = {},
	onChange,
}: {
	sections: string[];
	value: Record<string, string> | undefined;
	onChange(icons: Record<string, string> | undefined): void;
}) {
	const [library, setLibrary] = useState<{ icons: Icons; tags: Tags }>();
	const [failed, setFailed] = useState(false);
	const [open, setOpen] = useState<string>();
	const id = useId();

	useEffect(() => {
		let isCurrent = true;
		Promise.all([loadIcons(), import('lucide-static/tags.json')]).then(
			([icons, { default: tags }]) =>
				isCurrent && setLibrary({ icons, tags: tags as Tags }),
			() => isCurrent && setFailed(true),
		);
		return () => {
			isCurrent = false;
		};
	}, []);

	/** Without a name, the section goes back to the suggestion. */
	const choose = (title: string, name?: string) => {
		const others = Object.entries(value).filter(
			([key]) => chosenIcon({ [key]: '-' }, title) === undefined,
		);
		const next = Object.fromEntries(name ? [...others, [title, name]] : others);
		onChange(Object.keys(next).length > 0 ? next : undefined);
		setOpen(undefined);
		document.getElementById(`${id}-${sections.indexOf(title)}`)?.focus();
	};

	return (
		<fieldset className="field">
			<legend>Section icons</legend>
			{failed && <p className="problem">The icons could not be loaded.</p>}
			{library && (
				<ul className="section-icons">
					{sections.map((title, index) => {
						const chosen = chosenIcon(value, title);
						const current = chosen ?? suggestIcon(title) ?? NO_ICON;
						const isOpen = open === title;
						return (
							<li key={title}>
								<span className="section-icon">
									{hasIcon(library.icons, current) && (
										<Drawing icons={library.icons} name={current} />
									)}
								</span>
								<span className="section-title">
									{title}
									<span className="soft">
										{current === NO_ICON ? 'No icon' : current}
										{!chosen && current !== NO_ICON && ' · Suggested'}
									</span>
								</span>
								<button
									type="button"
									className="text-button"
									id={`${id}-${index}`}
									aria-expanded={isOpen}
									aria-label={`Change the icon of ${title}`}
									onClick={() => setOpen(isOpen ? undefined : title)}
								>
									{isOpen ? 'Close' : 'Change'}
								</button>
								{isOpen && (
									<Picker
										{...library}
										title={title}
										current={current}
										isChosen={chosen !== undefined}
										onChoose={(name) => choose(title, name)}
									/>
								)}
							</li>
						);
					})}
				</ul>
			)}
		</fieldset>
	);
}

function Picker({
	icons,
	tags,
	title,
	current,
	isChosen,
	onChoose,
}: {
	icons: Icons;
	tags: Tags;
	title: string;
	current: string;
	isChosen: boolean;
	onChoose(name?: string): void;
}) {
	const [text, setText] = useState('');
	const found = searchIcons(text, icons, tags);
	return (
		<fieldset className="picker">
			<legend className="hidden">Icon of {title}</legend>
			<input
				// biome-ignore lint/a11y/noAutofocus: the person has just asked for it
				autoFocus
				className="input"
				type="search"
				value={text}
				placeholder="Search icons, such as “colors”"
				aria-label="Search icons"
				onChange={(event) => setText(event.target.value)}
			/>
			<div className="icon-grid">
				{found.map((name) => (
					<button
						key={name}
						type="button"
						title={name}
						aria-label={name}
						aria-pressed={name === current}
						onClick={() => onChoose(name)}
					>
						<Drawing icons={icons} name={name} />
					</button>
				))}
			</div>
			<output className="soft">
				{found.length === 0 && 'No icon with this name. Try another word.'}
				{found.length === MAX_RESULTS && 'Type more to see other icons.'}
			</output>
			<div className="actions">
				<button
					type="button"
					className="button"
					aria-pressed={current === NO_ICON}
					onClick={() => onChoose(NO_ICON)}
				>
					No icon
				</button>
				{isChosen && (
					<button type="button" className="button" onClick={() => onChoose()}>
						Use the suggestion
					</button>
				)}
			</div>
		</fieldset>
	);
}
