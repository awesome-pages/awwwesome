import { SiteConfigV1Schema } from '@awesome-pages/parser/core';
import { parse } from 'yaml';
import type { z } from 'zod';
import {
	commonSettings,
	type Settings,
	type TemplateSettings,
	templateSettings,
} from './settings';
import { findTheme, settingsSchema } from './themes';
import type { Theme } from './themes/theme';

type FileConfig = Omit<z.output<typeof SiteConfigV1Schema>, 'theme'>;

/** A site drawn by one of the themes */
export interface ThemeConfig extends FileConfig {
	theme: Theme;
	settings: Settings;
}

/** A site drawn by a template that the owner of the list wrote */
export interface TemplateConfig extends FileConfig {
	/** Named after its file, which is beside the configuration */
	theme: { name: string; file: string };
	settings: TemplateSettings;
}

export type Config = ThemeConfig | TemplateConfig;

export const hasTemplate = (config: Config): config is TemplateConfig =>
	'file' in config.theme;

function check<Output>(
	schema: {
		safeParse(
			input: unknown,
		): { success: true; data: Output } | { success: false; error: z.ZodError };
	},
	input: unknown,
	prefix: string[] = [],
): Output {
	const result = schema.safeParse(input);
	if (result.success) return result.data;
	const problems = result.error.issues.map(({ path, message }) => {
		const place = [...prefix, ...path].join('.');
		return place ? `${place}: ${message}` : message;
	});
	throw new Error(problems.join('\n'));
}

/** Reads the text of awwwesome.yml. An empty file is a valid one. */
export function readConfig(yaml: string, themeName?: string): Config {
	const { theme: chosen, ...config } = check(
		SiteConfigV1Schema,
		parse(yaml) ?? {},
	);
	const isTemplate = 'file' in chosen;
	if (isTemplate && !themeName) {
		// The parser fills in the name of a theme, which a template is not
		const { name: _, ...written } = chosen;
		const settings = check(templateSettings, written, ['theme']);
		const { file } = settings;
		return { ...config, theme: { name: file, file }, settings };
	}
	const theme = findTheme(themeName ?? chosen.name);
	// Settings of another theme, such as "bands", do not apply to this one.
	// Of a template, only the common ones mean the same
	const known = Object.fromEntries(
		Object.entries(chosen).filter(([key]) =>
			isTemplate
				? key in commonSettings
				: theme.name === chosen.name || !isExtraOf(chosen.name, key),
		),
	);
	const settings = check(
		settingsSchema(theme),
		{ ...known, name: theme.name },
		['theme'],
	);
	return { ...config, theme, settings };
}

const isExtraOf = (themeName: string, key: string) =>
	key in findTheme(themeName).extras;
