export type Mode = 'light' | 'dark';

/** What the preview shows that is not in the file of the settings. */
export interface View {
	/** The decorations to show, whatever the date */
	season?: string;
	/** Chosen with the button of the site, which the preview cannot store */
	mode?: Mode;
}

/** Attributes that come first win over the ones that the page already has. */
export function withView(html: string, { season, mode }: View): string {
	const attributes = [
		season && `data-season="${season}"`,
		mode && `data-mode="${mode}"`,
	].filter(Boolean);
	return attributes.length > 0
		? html.replace('<html ', `<html ${attributes.join(' ')} `)
		: html;
}

/** Goes at the end of the page, and only in the preview. */
export const FRAME_SCRIPT = `<script>
// In a page without an address, following "#section" would leave the page
addEventListener('click', (event) => {
	const link = event.target.closest('a[href^="#"]');
	if (!link) return;
	event.preventDefault();
	const target = document.getElementById(link.hash.slice(1));
	// scrollIntoView would also scroll the page around the preview
	if (target) scrollTo(0, target.getBoundingClientRect().top + scrollY - 24);
});
// The page is made again after each change, and has nowhere to store the mode
new MutationObserver(() => {
	parent.postMessage({ previewMode: document.documentElement.dataset.mode }, '*');
}).observe(document.documentElement, { attributeFilter: ['data-mode'] });
</script>`;

/** The mode that the preview has just told, if that is what it said. */
export function readMode(message: unknown): Mode | undefined {
	const mode = (message as { previewMode?: unknown } | null)?.previewMode;
	return mode === 'light' || mode === 'dark' ? mode : undefined;
}
