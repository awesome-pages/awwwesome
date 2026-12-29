import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { BANDS, FONT_NAMES, type Settings, themes } from '../../src';
import { type Draft, draftToYaml } from './draft';
import { download } from './files';
import { addressToAdd, CONFIG_FILE } from './github';
import type { List } from './list';
import { Preview } from './Preview';
import { Brand, CopyButton, Field, Segmented } from './parts';
import { titleOf } from './Start';

const SWATCHES = ['#2563eb', '#0f766e', '#d97706', '#e11d48', '#7c3aed'];
const FONTS: Record<string, string> = {
	system: 'System font',
	serif: 'Serif',
	tahoma: 'Tahoma',
	inter: 'Inter',
	'plus-jakarta-sans': 'Plus Jakarta Sans',
	'jetbrains-mono': 'JetBrains Mono',
	archivo: 'Archivo',
	'press-start-2p': 'Press Start 2P',
	'playfair-display': 'Playfair Display',
	bangers: 'Bangers',
};

export function Configurator({
	list,
	draft,
	onChange,
}: {
	list: List;
	draft: Draft;
	onChange(draft: Draft): void;
}) {
	const [isFileOpen, setIsFileOpen] = useState(false);
	const [tab, setTab] = useState<'settings' | 'preview'>('settings');
	const appearance = useRef<HTMLElement>(null);
	const yaml = draftToYaml(draft, list);
	const theme = themes.find(({ name }) => name === draft.theme) ?? themes[0];
	if (!theme) return null;

	const settings = { ...theme.defaults, ...draft.settings } as Settings;
	const change = (part: Partial<Draft>) => onChange({ ...draft, ...part });
	const set = (key: string, value: unknown) =>
		change({ settings: { ...draft.settings, [key]: value } });

	/** Leads to the settings of the theme, which are below all the others. */
	const showAppearance = ({ detail }: MouseEvent) => {
		// Arrow keys also "click", but they are used to go through the themes
		if (detail === 0) return;
		const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
		appearance.current?.scrollIntoView({
			behavior: isCalm ? 'auto' : 'smooth',
			block: 'start',
		});
	};

	const available = list.sections.filter(
		({ title }) => !draft.hide.includes(title),
	);

	return (
		<div className="workspace" data-tab={tab}>
			<header className="bar top">
				<Brand />
				<div className="origin">
					<span className="mono">{list.address ?? 'Your bookmarks'}</span>
					<a href={list.address ? '#/' : '#/import'}>
						{list.address ? 'Change' : 'Edit list'}
					</a>
					<span className="soft">
						{list.links} links in {list.sections.length} sections
					</span>
				</div>
				<div className="actions">
					<button
						type="button"
						className={list.repository ? 'button' : 'button primary'}
						aria-expanded={isFileOpen}
						onClick={() => setIsFileOpen(!isFileOpen)}
					>
						{list.address ? 'See the file' : 'Get the files'}
					</button>
					<AddButton
						list={list}
						yaml={yaml}
						onClick={() => setIsFileOpen(true)}
					/>
				</div>
			</header>

			<div className="tabs">
				<Segmented
					label="Show"
					options={[
						['settings', 'Settings'],
						['preview', 'Preview'],
					]}
					value={tab}
					onChange={(next) => setTab(next)}
				/>
			</div>

			<div className="settings">
				{list.notice && <p className="problem">{list.notice}</p>}
				<fieldset className="group">
					<legend>Theme</legend>
					<div className="themes">
						{themes.map(({ name, description }) => (
							// biome-ignore lint/a11y/useKeyWithClickEvents: only a shortcut for pointers
							<label key={name} title={description} onClick={showAppearance}>
								<input
									type="radio"
									name="theme"
									checked={name === theme.name}
									onChange={() => change({ theme: name })}
								/>
								<img
									src={`./themes/${name}.jpg`}
									alt=""
									width="640"
									height="400"
								/>
								<span>{titleOf(name)}</span>
							</label>
						))}
					</div>
				</fieldset>

				<section className="group" ref={appearance}>
					<h2>Appearance</h2>
					<ColorField
						label="Color"
						value={settings.color}
						swatches={[theme.defaults.color, ...SWATCHES]}
						onChange={(color) => set('color', color)}
					/>
					<Field label="Font">
						{(id) => (
							<select
								id={id}
								className="input"
								value={settings.font}
								onChange={(event) => set('font', event.target.value)}
							>
								{FONT_NAMES.map((name) => (
									<option key={name} value={name}>
										{FONTS[name] ?? name}
									</option>
								))}
							</select>
						)}
					</Field>
					<Segmented
						label="Mode"
						options={[
							['light', 'Light'],
							['dark', 'Dark'],
							['auto', 'Auto'],
						]}
						value={settings.mode}
						onChange={(mode) => set('mode', mode)}
					/>
					{'icon' in theme.extras && (
						<Field label="Icon">
							{(id) => (
								<input
									id={id}
									className="input"
									value={String(draft.settings.icon ?? '')}
									placeholder="An emoji, such as 🔍"
									maxLength={16}
									onChange={(event) =>
										set('icon', event.target.value.trim() || undefined)
									}
								/>
							)}
						</Field>
					)}
					{'bands' in theme.extras && (
						<Bands
							value={draft.settings.bands as string[] | undefined}
							standard={[settings.color, ...BANDS]}
							onChange={(bands) => set('bands', bands)}
						/>
					)}
				</section>

				<section className="group">
					<h2>Organization</h2>
					<Segmented
						label="Group by"
						options={[
							['section', 'Section'],
							['marker', 'Marker'],
							['none', 'None'],
						]}
						value={settings.groupBy}
						onChange={(groupBy) => set('groupBy', groupBy)}
					/>
					<Segmented
						label="Sort by"
						options={[
							['original', 'Original'],
							['name', 'Name'],
						]}
						value={settings.sortBy}
						onChange={(sortBy) => set('sortBy', sortBy)}
					/>
				</section>

				<section className="group">
					<h2>Content</h2>
					<Field label="Title">
						{(id) => (
							<input
								id={id}
								className="input"
								value={draft.title}
								placeholder={list.title}
								onChange={(event) => change({ title: event.target.value })}
							/>
						)}
					</Field>
					<Field label="Description">
						{(id) => (
							<textarea
								id={id}
								className="input"
								rows={2}
								value={draft.description}
								placeholder={list.description}
								onChange={(event) =>
									change({ description: event.target.value })
								}
							/>
						)}
					</Field>
					{draft.markers.length > 0 && (
						<fieldset className="field">
							<legend>Markers</legend>
							<ul className="markers">
								{draft.markers.map(({ symbol, label }) => (
									<li key={symbol}>
										<span title={symbol}>{symbol}</span>
										<input
											className="input"
											value={label}
											placeholder="What does it mean?"
											aria-label={`Meaning of ${symbol}`}
											onChange={(event) =>
												change({
													markers: draft.markers.map((marker) =>
														marker.symbol === symbol
															? { symbol, label: event.target.value }
															: marker,
													),
												})
											}
										/>
									</li>
								))}
							</ul>
						</fieldset>
					)}
					<Field label="Hidden sections">
						{(id) => (
							<>
								{draft.hide.length > 0 && (
									<ul className="chips">
										{draft.hide.map((title) => (
											<li key={title}>
												{title}
												<button
													type="button"
													aria-label={`Show ${title}`}
													onClick={() =>
														change({
															hide: draft.hide.filter((t) => t !== title),
														})
													}
												>
													×
												</button>
											</li>
										))}
									</ul>
								)}
								<select
									id={id}
									className="input"
									value=""
									// The site needs at least one section
									disabled={available.length < 2}
									onChange={(event) =>
										change({ hide: [...draft.hide, event.target.value] })
									}
								>
									<option value="">Hide a section…</option>
									{[...new Set(available.map(({ title }) => title))].map(
										(title) => (
											<option key={title}>{title}</option>
										),
									)}
								</select>
							</>
						)}
					</Field>
				</section>
				<button
					type="button"
					className="text-button"
					onClick={() => change({ settings: {} })}
				>
					Reset to theme defaults
				</button>
			</div>

			<Preview list={list} yaml={yaml} />

			{isFileOpen && (
				<FilePanel
					yaml={yaml}
					list={list}
					onClose={() => setIsFileOpen(false)}
				/>
			)}
		</div>
	);
}

/** Leaves the change ready in GitHub, where the person reviews and confirms. */
function AddButton({
	list: { repository, branch, hasFile },
	yaml,
	onClick,
}: {
	list: List;
	yaml: string;
	onClick(): void;
}) {
	if (!repository || !branch) return null;
	return (
		<a
			className="button primary"
			href={addressToAdd(repository, branch, yaml, Boolean(hasFile))}
			target="_blank"
			rel="noopener"
			onClick={() => {
				// To paste there, as GitHub does not fill in a file that exists
				if (hasFile) navigator.clipboard?.writeText(yaml).catch(() => {});
				onClick();
			}}
		>
			{hasFile ? 'Update my repository' : 'Add to my repository'}
		</a>
	);
}

const instructions = ({ address, repository, hasFile }: List) => {
	if (!repository && address)
		return 'Save this file in a repository of yours. The site reads the list from its address, so it can stay where it is.';
	if (!repository)
		return 'Save both files in the same folder of your repository.';
	return hasFile
		? 'Your repository already has this file. “Update my repository” copies the new one and opens the editor of GitHub: replace everything there with it.'
		: '“Add to my repository” opens GitHub with this file filled in, and you confirm it there. If the list is not yours, GitHub offers to suggest it to the owner.';
};

function FilePanel({
	yaml,
	list,
	onClose,
}: {
	yaml: string;
	list: List;
	onClose(): void;
}) {
	useEffect(() => {
		const close = (event: KeyboardEvent) => {
			if (event.key === 'Escape') onClose();
		};
		document.addEventListener('keydown', close);
		return () => document.removeEventListener('keydown', close);
	}, [onClose]);
	return (
		<section className="panel file" aria-label={CONFIG_FILE}>
			<div className="bar">
				<h2 className="mono">{CONFIG_FILE}</h2>
				<button
					type="button"
					className="icon-button"
					aria-label="Close"
					onClick={onClose}
				>
					×
				</button>
			</div>
			<pre>{yaml}</pre>
			<p className="soft">
				{instructions(list)} Then{' '}
				<a
					href="https://github.com/awesome-pages/awwwesome#publish-your-list"
					target="_blank"
					rel="noopener"
				>
					add the GitHub Action
				</a>{' '}
				that publishes the site.
			</p>
			<div className="actions">
				<button
					type="button"
					className={list.repository ? 'button' : 'button primary'}
					onClick={() => download(CONFIG_FILE, yaml, 'application/yaml')}
				>
					Download
				</button>
				{!list.address && (
					<button
						type="button"
						className="button"
						onClick={() =>
							download('README.md', list.markdown, 'text/markdown')
						}
					>
						README.md
					</button>
				)}
				<CopyButton text={yaml} />
			</div>
		</section>
	);
}

const isColor = (text: string) => /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(text);

function ColorField({
	label,
	value,
	swatches,
	onChange,
}: {
	label: string;
	value: string;
	swatches: string[];
	onChange(color: string): void;
}) {
	// What is being typed only becomes the color when it is one
	const [typing, setTyping] = useState<string>();
	return (
		<Field label={label}>
			{(id) => (
				<div className="colors">
					{[...new Set(swatches)].map((color) => (
						<button
							key={color}
							type="button"
							className="swatch"
							style={{ background: color }}
							aria-label={color}
							aria-pressed={color === value.toLowerCase()}
							onClick={() => {
								setTyping(undefined);
								onChange(color);
							}}
						/>
					))}
					<input
						id={id}
						className="input mono"
						value={typing ?? value}
						spellCheck={false}
						maxLength={7}
						aria-invalid={typing !== undefined && !isColor(typing)}
						onChange={(event) => {
							const text = event.target.value.trim();
							setTyping(text);
							if (isColor(text)) onChange(text);
						}}
						onBlur={() => setTyping(undefined)}
					/>
				</div>
			)}
		</Field>
	);
}

function Bands({
	value,
	standard,
	onChange,
}: {
	value: string[] | undefined;
	standard: string[];
	onChange(bands: string[] | undefined): void;
}) {
	const bands = value ?? standard;
	return (
		<fieldset className="field">
			<legend>Colors of the bands</legend>
			<div className="colors">
				{bands.map((color, index) => (
					<input
						// biome-ignore lint/suspicious/noArrayIndexKey: the position is the identity of a band
						key={index}
						type="color"
						value={color}
						aria-label={`Band ${index + 1}`}
						onChange={(event) =>
							onChange(bands.with(index, event.target.value))
						}
					/>
				))}
				{bands.length < 12 && (
					<button
						type="button"
						className="icon-button"
						aria-label="Add a band"
						onClick={() => onChange([...bands, '#38bdf8'])}
					>
						+
					</button>
				)}
				{bands.length > 1 && (
					<button
						type="button"
						className="icon-button"
						aria-label="Remove the last band"
						onClick={() => onChange(bands.slice(0, -1))}
					>
						−
					</button>
				)}
				{value && (
					<button
						type="button"
						className="text-button"
						onClick={() => onChange(undefined)}
					>
						Reset
					</button>
				)}
			</div>
		</fieldset>
	);
}
