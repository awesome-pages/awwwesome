import { z } from 'zod';
import { commonSettings, type Settings } from '../settings';
import { arcade } from './arcade';
import { bento } from './bento';
import { blueprint } from './blueprint';
import { board } from './board';
import { chat } from './chat';
import { classic } from './classic';
import { columns } from './columns';
import { comic } from './comic';
import { desktop } from './desktop';
import { dex } from './dex';
import { elements } from './elements';
import { guide } from './guide';
import { minimal } from './minimal';
import { moodboard } from './moodboard';
import { newspaper } from './newspaper';
import { poster } from './poster';
import { profile } from './profile';
import { roadmap } from './roadmap';
import { search } from './search';
import { stamps } from './stamps';
import { swatch } from './swatch';
import { swiss } from './swiss';
import { table } from './table';
import { terminal } from './terminal';
import type { Theme } from './theme';
import { toolbox } from './toolbox';
import { trail } from './trail';
import { wada } from './wada';

/** In the order they are offered. The first one is the default. */
export const themes = [
	classic,
	guide,
	terminal,
	poster,
	table,
	board,
	columns,
	bento,
	wada,
	minimal,
	swiss,
	desktop,
	arcade,
	newspaper,
	elements,
	comic,
	blueprint,
	stamps,
	toolbox,
	swatch,
	profile,
	dex,
	trail,
	roadmap,
	chat,
	search,
	moodboard,
] as Theme[];

export function findTheme(name: string): Theme {
	const theme = themes.find((candidate) => candidate.name === name);
	if (!theme) {
		const names = themes.map((candidate) => candidate.name).join(', ');
		throw new Error(`theme.name: "${name}" does not exist. Use ${names}`);
	}
	return theme;
}

/** Settings accepted by a theme: the common ones and its own. */
export const settingsSchema = ({ defaults, extras }: Theme) =>
	z
		.object({
			name: z.string(),
			color: commonSettings.color.default(defaults.color),
			font: commonSettings.font.default(defaults.font),
			mode: commonSettings.mode.default(defaults.mode),
			groupBy: commonSettings.groupBy.default(defaults.groupBy),
			sortBy: commonSettings.sortBy.default(defaults.sortBy),
			decorations: commonSettings.decorations.default(false),
			head: commonSettings.head,
			...extras,
		})
		.strict() as unknown as z.ZodType<Settings, z.ZodTypeDef, unknown>;
