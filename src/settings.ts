import { z } from 'zod';
import { FONT_NAMES } from './fonts';

export const hexColor = z
	.string({
		invalid_type_error:
			'must be a color between quotes, such as "#3B82F6". Without quotes, YAML reads it as a comment',
	})
	.regex(
		/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i,
		'must be a hexadecimal color, such as "#3B82F6"',
	);

/** Settings that mean the same in every theme, so that switching keeps them. */
export const commonSettings = {
	color: hexColor,
	font: z.enum(FONT_NAMES),
	mode: z.enum(['light', 'dark', 'auto']),
	groupBy: z.enum(['section', 'marker', 'none']),
	sortBy: z.enum(['original', 'name']),
	/** Drawings that show up by themselves near some dates */
	decorations: z.boolean(),
	/** A file beside the configuration, with markup for the head of the page */
	head: z.string().trim().min(1).optional(),
};

export type Settings = z.infer<z.ZodObject<typeof commonSettings>>;

/** What a theme decides. Decorations and the head are always up to the owner. */
export type ThemeDefaults = Omit<Settings, 'decorations' | 'head'>;

/**
 * Settings of a template that the owner of the list wrote. Only the ones
 * that shape the data are checked: the others are for the template to read.
 */
export const templateSettings = z
	.object({
		file: z.string().trim().min(1),
		groupBy: commonSettings.groupBy.default('section'),
		sortBy: commonSettings.sortBy.default('original'),
	})
	.passthrough();

export type TemplateSettings = z.infer<typeof templateSettings>;
