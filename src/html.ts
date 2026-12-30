/** Markup that is already safe to put in a page. */
export class Html {
	constructor(readonly value: string) {}
	toString() {
		return this.value;
	}
}

type Value = Html | string | number | false | null | undefined | Value[];

const ENTITIES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;',
};

const escapeText = (text: string) =>
	text.replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char);

function toMarkup(value: Value): string {
	if (value === false || value === null || value === undefined) return '';
	if (value instanceof Html) return value.value;
	if (Array.isArray(value)) return value.map(toMarkup).join('');
	return escapeText(String(value));
}

/** Template tag that escapes everything, except other `html` templates. */
export const html = (strings: TemplateStringsArray, ...values: Value[]) =>
	new Html(
		strings.reduce(
			(markup, part, index) => markup + toMarkup(values[index - 1]) + part,
		),
	);

/** Only for markup of this package, of the parser or of the owner of the site. */
export const raw = (markup: string) => new Html(markup);
