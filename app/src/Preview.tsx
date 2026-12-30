import { useEffect, useRef, useState } from 'react';
import type { Settings } from '../../src';
import { readConfig, renderSite } from '../../src';
import { FRAME_SCRIPT, type Mode, readMode, withView } from './frame';
import type { List } from './list';

/** Below this width the themes change to their layout for small screens */
const DESKTOP = 1280;
const MOBILE = 390;

/** Renders the site with the same file that will be downloaded. */
export function Preview({
	list,
	yaml,
	mode,
	season,
}: {
	list: List;
	yaml: string;
	/** The one in the settings of the site */
	mode: Settings['mode'];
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
	const page = useRef<HTMLIFrameElement>(null);
	/** Not a state, because the preview already shows it when it changes */
	const chosenMode = useRef<Mode>(undefined);

	useEffect(() => {
		const listen = ({ source, data }: MessageEvent) => {
			if (source !== page.current?.contentWindow) return;
			chosenMode.current = readMode(data) ?? chosenMode.current;
		};
		window.addEventListener('message', listen);
		return () => window.removeEventListener('message', listen);
	}, []);

	// The last choice wins, and this has to come before the page is made
	// biome-ignore lint/correctness/useExhaustiveDependencies: only when it changes
	useEffect(() => {
		chosenMode.current = undefined;
	}, [mode]);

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
				setHtml(withView(site.html, { season, mode: chosenMode.current }));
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
					ref={page}
					srcDoc={html && html + FRAME_SCRIPT}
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
