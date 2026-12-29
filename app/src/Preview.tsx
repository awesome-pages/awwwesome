import { useEffect, useRef, useState } from 'react';
import { readConfig, renderSite } from '../../src';
import type { List } from './list';

/** Below this width the themes change to their layout for small screens */
const DESKTOP = 1280;
const MOBILE = 390;

/** In a page without an address, following "#section" would leave the page */
const ANCHORS = `<script>addEventListener('click', (event) => {
	const link = event.target.closest('a[href^="#"]');
	if (!link) return;
	event.preventDefault();
	const target = document.getElementById(link.hash.slice(1));
	// scrollIntoView would also scroll the page around the preview
	if (target) scrollTo(0, target.getBoundingClientRect().top + scrollY - 24);
})</script>`;

/** Renders the site with the same file that will be downloaded. */
export function Preview({
	list,
	yaml,
	season,
}: {
	list: List;
	yaml: string;
	/** The decorations to show, whatever the date */
	season?: string;
}) {
	const [html, setHtml] = useState('');
	const [problem, setProblem] = useState('');
	const [isMobile, setIsMobile] = useState(
		() => matchMedia('(max-width: 40rem)').matches,
	);
	const [size, setSize] = useState({ width: DESKTOP, height: 800 });
	const frame = useRef<HTMLDivElement>(null);

	useEffect(() => {
		let isCurrent = true;
		const timer = setTimeout(async () => {
			try {
				const site = await renderSite(
					list.markdown,
					readConfig(yaml),
					list.source,
					new URL('.', location.href).href,
				);
				if (!isCurrent) return;
				setHtml(
					season
						? site.html.replace('<html ', `<html data-season="${season}" `)
						: site.html,
				);
				setProblem('');
			} catch (error) {
				if (isCurrent) setProblem((error as Error).message);
			}
		}, 150);
		return () => {
			isCurrent = false;
			clearTimeout(timer);
		};
	}, [list, yaml, season]);

	useEffect(() => {
		if (!frame.current) return;
		const observer = new ResizeObserver(([entry]) => {
			if (entry) setSize(entry.contentRect);
		});
		observer.observe(frame.current);
		return () => observer.disconnect();
	}, []);

	const width = isMobile ? MOBILE : Math.max(DESKTOP, size.width);
	const scale = Math.min(1, size.width / width);

	const openInTab = () => {
		const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
		window.open(url, '_blank', 'noopener');
		setTimeout(() => URL.revokeObjectURL(url), 60_000);
	};

	return (
		<section className="preview" aria-label="Preview">
			<div className="bar toolbar">
				<fieldset className="segmented">
					<legend className="hidden">Screen</legend>
					{[false, true].map((mobile) => (
						<label key={String(mobile)}>
							<input
								type="radio"
								name="screen"
								checked={isMobile === mobile}
								onChange={() => setIsMobile(mobile)}
							/>
							<span>{mobile ? 'Mobile' : 'Desktop'}</span>
						</label>
					))}
				</fieldset>
				<button type="button" className="text-button" onClick={openInTab}>
					Open in new tab ↗
				</button>
			</div>
			{problem && (
				<p className="problem" role="alert">
					{problem}
				</p>
			)}
			<div className="frame" ref={frame}>
				{/* Lists are written by third parties: the page gets no access to this one */}
				<iframe
					title="Preview of the site"
					srcDoc={html && html + ANCHORS}
					sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
					style={{
						width,
						height: size.height / scale,
						transform: `scale(${scale})`,
						marginLeft: Math.max(0, (size.width - width * scale) / 2),
					}}
				/>
			</div>
		</section>
	);
}
