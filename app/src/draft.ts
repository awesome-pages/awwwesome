import { type ConfigDraft, writeConfig } from '../../src';
import type { List } from './list';

/** What is being chosen. Unlike ConfigDraft, every field has a value. */
export interface Draft {
	title: string;
	description: string;
	markers: { symbol: string; label: string }[];
	hide: string[];
	theme: string;
	settings: Record<string, unknown>;
}

/** A theme that the person chose wins over the one that the repository has. */
export function startDraft(list: List, chosen?: string | null): Draft {
	const { existing } = list;
	const current = existing?.theme ?? 'classic';
	const theme = chosen ?? current;
	const markers = existing?.markers ?? list.markers;
	return {
		title: existing?.title ?? list.title,
		description: existing?.description ?? list.description,
		markers: Object.entries(markers).map(([symbol, label]) => ({
			symbol,
			label: label === symbol ? '' : label,
		})),
		hide: existing?.hide ?? list.hidden,
		theme,
		settings: theme === current ? (existing?.settings ?? {}) : {},
	};
}

const same = (a: string[], b: string[]) =>
	a.length === b.length && a.every((value) => b.includes(value));

/** The file for the repository, which is also what the preview is made from. */
export function draftToYaml(draft: Draft, list: List): string {
	const isLabeled = draft.markers.some(({ label }) => label.trim());
	const config: ConfigDraft = {
		source: list.path,
		title: differs(draft.title, list.title),
		description: differs(draft.description, list.description),
		// Naming one symbol makes the parser look only for the ones in the file
		markers: isLabeled
			? Object.fromEntries(
					draft.markers.map(({ symbol, label }) => [
						symbol,
						label.trim() || symbol,
					]),
				)
			: undefined,
		hide: same(draft.hide, list.hidden) ? undefined : draft.hide,
		theme: draft.theme,
		// Nothing here edits the file for the head: it stays as the repository has it
		settings: { ...draft.settings, head: list.existing?.settings.head },
	};
	return writeConfig(config);
}

const differs = (value: string, standard: string) =>
	value.trim() && value.trim() !== standard ? value.trim() : undefined;
