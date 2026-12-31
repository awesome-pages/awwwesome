import { useCallback, useState } from 'react';
import {
	BACKGROUNDS,
	BANDS,
	BUTTONS,
	CHAT_COLORS,
	type ChatColors,
	FONT_NAMES,
	PALETTES,
	PATTERNS,
	PICTURE_SIZES,
	type Settings,
	TILES,
	themes,
} from '../../src';
import { type Draft, draftToYaml } from './draft';
import { demoOf } from './examples';
import { download } from './files';
import { addressToAdd, CONFIG_FILE } from './github';
import type { List } from './list';
import { Preview } from './Preview';
import { PublishPanel } from './Publish';
import { Brand, CopyButton, Field, Panel, Segmented } from './parts';
import { SectionIcons } from './SectionIcons';
import { titleOf } from './Start';
import { suggestThemes } from './suggest';
import { ThemeDialog } from './ThemeDialog';
import { ThemePicker } from './ThemePicker';

const SWATCHES = ['#2563eb', '#0f766e', '#d97706', '#e11d48', '#7c3aed'];
/** Preview images in each conversation, for who chooses to have them */
const IMAGES = 5;
const FONTS: Record<string, string> = {
	system: 'System font',
	serif: 'Serif',
	tahoma: 'Tahoma',
	inter: 'Inter',
	'plus-jakarta-sans': 'Plus Jakarta Sans',
	nunito: 'Nunito',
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
	const [panel, setPanel] = useState<'file' | 'publish' | null>(null);
	const close = useCallback(() => setPanel(null), []);
	const toggle = (name: 'file' | 'publish') =>
		setPanel(panel === name ? null : name);
	const [season, setSeason] = useState<'halloween' | 'christmas'>('halloween');
	const isPublished = Boolean(list.hasFile && list.workflow?.exists);
	const [tab, setTab] = useState<'settings' | 'preview'>('settings');
	const [isBrowsing, setIsBrowsing] = useState(false);
	const yaml = draftToYaml(draft, list);
	const theme = themes.find(({ name }) => name === draft.theme) ?? themes[0];
	if (!theme) return null;

	const colors = (draft.settings.colors ?? 'plum') as ChatColors;
	const standard =
		'colors' in theme.extras ? CHAT_COLORS[colors] : theme.defaults.color;
	const settings = {
		...theme.defaults,
		...draft.settings,
		// Choosing the standard color again leaves it undefined
		color: draft.settings.color ?? standard,
	} as Settings;
	const change = (part: Partial<Draft>) => onChange({ ...draft, ...part });
	const set = (key: string, value: unknown) =>
		change({ settings: { ...draft.settings, [key]: value } });

	const suggestions = suggestThemes(list, draft.hide);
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
						className="button"
						aria-expanded={panel === 'file'}
						onClick={() => toggle('file')}
					>
						See the file
					</button>
					{list.repository && list.branch && isPublished ? (
						<UpdateButton
							repository={list.repository}
							branch={list.branch}
							yaml={yaml}
							onClick={() => setPanel('file')}
						/>
					) : (
						<button
							type="button"
							className="button primary"
							aria-expanded={panel === 'publish'}
							onClick={() => toggle('publish')}
						>
							{list.repository ? 'Add to my repository' : 'Publish'}
						</button>
					)}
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
				<ThemePicker
					value={theme.name}
					description={theme.description}
					suggestions={suggestions}
					onChange={(name) => change({ theme: name })}
					onBrowse={() => setIsBrowsing(true)}
				/>

				<section className="group">
					<h2>Appearance</h2>
					<ColorField
						label="Color"
						value={settings.color}
						swatches={[standard, ...SWATCHES]}
						onChange={(color) =>
							set('color', color === standard ? undefined : color)
						}
					/>
					{'colors' in theme.extras && (
						<Choice
							label="Set of colors"
							names={Object.keys(CHAT_COLORS)}
							value={draft.settings.colors}
							onChange={(name) =>
								// Each set has its own color for buttons and news
								change({
									settings: {
										...draft.settings,
										colors: name,
										color: undefined,
									},
								})
							}
						/>
					)}
					{'pattern' in theme.extras && (
						<Choice
							label="Behind the messages"
							names={PATTERNS}
							value={draft.settings.pattern}
							onChange={(name) => set('pattern', name)}
						/>
					)}
					{'size' in theme.extras && (
						<>
							<Choice
								label="Size of the pictures"
								names={PICTURE_SIZES}
								value={draft.settings.size}
								onChange={(name) => set('size', name)}
							/>
							<p className="soft">
								The picture of each website is downloaded when your site is
								published. Until then, the preview shows posters with the names.{' '}
								{demoOf(theme.name) && (
									<a href={demoOf(theme.name)} target="_blank" rel="noopener">
										See it with real pictures
									</a>
								)}
							</p>
						</>
					)}
					{'favicons' in theme.extras && (
						<div className="field">
							<label className="check">
								<input
									type="checkbox"
									checked={Boolean(draft.settings.favicons)}
									onChange={(event) =>
										set('favicons', event.target.checked || undefined)
									}
								/>
								Site icons
							</label>
							{'images' in theme.extras && (
								<label className="check">
									<input
										type="checkbox"
										checked={Boolean(draft.settings.images)}
										onChange={(event) =>
											set('images', event.target.checked ? IMAGES : undefined)
										}
									/>
									Preview images in some links
								</label>
							)}
							<p className="soft">
								They are downloaded when your site is published, so the preview
								does not show them.
							</p>
						</div>
					)}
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
					{'avatar' in theme.extras && (
						<AvatarField
							value={draft.settings.avatar as string | undefined}
							owner={list.repository?.split('/')[0]}
							onChange={(avatar) => set('avatar', avatar)}
						/>
					)}
					{'buttons' in theme.extras && (
						<Choice
							label="Buttons"
							names={BUTTONS}
							value={draft.settings.buttons}
							onChange={(name) => set('buttons', name)}
						/>
					)}
					{'background' in theme.extras && (
						<Choice
							label="Background"
							names={BACKGROUNDS}
							value={draft.settings.background}
							onChange={(name) => set('background', name)}
						/>
					)}
					{'palette' in theme.extras && (
						<Segmented
							label="Colors of the samples"
							options={[
								['oklch', 'Calculated'],
								['wada', 'Sanzo Wada'],
							]}
							value={
								(draft.settings.palette ??
									PALETTES[0]) as (typeof PALETTES)[number]
							}
							onChange={(palette) =>
								set('palette', palette === PALETTES[0] ? undefined : palette)
							}
						/>
					)}
					{'note' in theme.extras && (
						<Field label="Line under the search">
							{(id) => (
								<input
									id={id}
									className="input"
									value={String(draft.settings.note ?? '')}
									placeholder={draft.description || 'No signup · No download'}
									onChange={(event) =>
										set('note', event.target.value || undefined)
									}
								/>
							)}
						</Field>
					)}
					{'tile' in theme.extras && (
						<Segmented
							label="Card tile"
							options={[
								['section-icon', 'Section icon'],
								['initials', 'Initials'],
								['favicon', 'Site icon'],
							]}
							value={
								(draft.settings.tile ?? TILES[0]) as (typeof TILES)[number]
							}
							onChange={(tile) =>
								set('tile', tile === TILES[0] ? undefined : tile)
							}
						/>
					)}
					{'tile' in theme.extras && draft.settings.tile === 'favicon' && (
						<p className="soft">
							The icons of the websites are downloaded when your site is
							published. Until then, the preview shows the initials.
						</p>
					)}
					{'icons' in theme.extras && (
						<SectionIcons
							sections={[...new Set(available.map(({ title }) => title))]}
							value={draft.settings.icons as Record<string, string> | undefined}
							onChange={(icons) => set('icons', icons)}
						/>
					)}
					{'bands' in theme.extras && (
						<Bands
							value={draft.settings.bands as string[] | undefined}
							standard={[settings.color, ...BANDS]}
							onChange={(bands) => set('bands', bands)}
						/>
					)}
					<div className="field">
						<label className="check">
							<input
								type="checkbox"
								checked={Boolean(settings.decorations)}
								onChange={(event) =>
									set('decorations', event.target.checked || undefined)
								}
							/>
							Seasonal decorations
						</label>
						<p className="soft">
							For Halloween, in October, and for Christmas, from December 1 to
							January 6. The rest of the year, nothing changes.
						</p>
					</div>
					{settings.decorations && (
						<Segmented
							label="See it as in"
							options={[
								['halloween', 'October'],
								['christmas', 'December'],
							]}
							value={season}
							onChange={(next) => setSeason(next)}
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

			<Preview
				list={list}
				yaml={yaml}
				mode={settings.mode}
				season={settings.decorations ? season : undefined}
			/>

			{isBrowsing && (
				<ThemeDialog
					value={theme.name}
					suggestions={suggestions}
					preview={(name) => (
						<Preview
							list={list}
							yaml={draftToYaml({ ...draft, theme: name }, list)}
							mode={settings.mode}
						/>
					)}
					onUse={(name) => change({ theme: name })}
					onClose={() => setIsBrowsing(false)}
				/>
			)}
			{panel === 'file' && (
				<FilePanel yaml={yaml} isPublished={isPublished} onClose={close} />
			)}
			{panel === 'publish' && (
				<PublishPanel list={list} yaml={yaml} onClose={close} />
			)}
		</div>
	);
}

/** With everything in place, a new version of the file is all it takes. */
function UpdateButton({
	repository,
	branch,
	yaml,
	onClick,
}: {
	repository: string;
	branch: string;
	yaml: string;
	onClick(): void;
}) {
	return (
		<a
			className="button primary"
			href={addressToAdd(repository, branch, yaml, true)}
			target="_blank"
			rel="noopener"
			onClick={() => {
				// To paste there, as GitHub does not fill in a file that exists
				navigator.clipboard?.writeText(yaml).catch(() => {});
				onClick();
			}}
		>
			Update my repository
		</a>
	);
}

function FilePanel({
	yaml,
	isPublished,
	onClose,
}: {
	yaml: string;
	isPublished: boolean;
	onClose(): void;
}) {
	return (
		<Panel title={CONFIG_FILE} onClose={onClose}>
			<pre>{yaml}</pre>
			{isPublished && (
				<p className="soft">
					“Update my repository” copies this file and opens the editor of
					GitHub: replace everything there with it and commit. The site updates
					by itself.
				</p>
			)}
			<div className="actions">
				<button
					type="button"
					className="button"
					onClick={() => download(CONFIG_FILE, yaml, 'application/yaml')}
				>
					Download
				</button>
				<CopyButton text={yaml} />
			</div>
		</Panel>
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

/** The first name is the default, which the file does not need to have. */
function Choice({
	label,
	names,
	value,
	onChange,
}: {
	label: string;
	names: readonly string[];
	value: unknown;
	onChange(name: string | undefined): void;
}) {
	return (
		<Segmented
			label={label}
			options={names.map((name) => [name, titleOf(name)] as const)}
			value={String(value ?? names[0])}
			onChange={(name) => onChange(name === names[0] ? undefined : name)}
		/>
	);
}

const isPicture = (text: string) =>
	/^https:\/\//i.test(text) && URL.canParse(text);

function AvatarField({
	value = '',
	owner = 'you',
	onChange,
}: {
	value: string | undefined;
	owner: string | undefined;
	onChange(avatar: string | undefined): void;
}) {
	// What is being typed only becomes the photo when it is an address
	const [typing, setTyping] = useState<string>();
	return (
		<Field label="Photo">
			{(id) => (
				<input
					id={id}
					className="input"
					type="url"
					value={typing ?? value}
					placeholder={`https://github.com/${owner}.png`}
					spellCheck={false}
					aria-invalid={Boolean(typing) && !isPicture(typing ?? '')}
					onChange={(event) => {
						const text = event.target.value.trim();
						setTyping(text);
						if (!text || isPicture(text)) onChange(text || undefined);
					}}
					onBlur={() => setTyping(undefined)}
				/>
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
