import { useCallback, useEffect, useState } from 'react';
import { readAddress } from './address';
import { Configurator } from './Configurator';
import { type Draft, startDraft } from './draft';
import { applyExample, findExample } from './examples';
import { type Bookmarks, Import } from './Import';
import { describeList, type List, loadList } from './list';
import { Brand, Problem } from './parts';
import { Showcase } from './Showcase';
import { Start } from './Start';
import { useSession } from './useSession';

const readRoute = () => location.hash.replace(/^#\/?/, '');

function useRoute() {
	const [route, setRoute] = useState(readRoute);
	useEffect(() => {
		const update = () => {
			setRoute(readRoute());
			window.scrollTo(0, 0);
		};
		window.addEventListener('hashchange', update);
		return () => window.removeEventListener('hashchange', update);
	}, []);
	return route;
}

interface Work {
	list: List;
	draft: Draft;
}

/**
 * Routes: "", "showcase", "example/<theme>", "import", "configure" and
 * "configure/<address>".
 */
export function App() {
	const route = useRoute();
	const [bookmarks, setBookmarks] = useSession<Bookmarks | null>(
		'bookmarks',
		null,
	);
	const [work, setWork] = useSession<Work | null>('work', null);
	const [problem, setProblem] = useState<Error>();

	/** Chosen in the first page, before there is a list */
	const [theme, setTheme] = useState<string | null>(null);

	const openAddress = useCallback(
		async (input: string, theme?: string | null) => {
			const address = readAddress(input);
			const list = await loadList(address);
			setWork({ list, draft: startDraft(list, theme) });
			location.hash = `#/configure/${address.id}`;
		},
		[setWork],
	);

	const example = findExample(route.match(/^example\/(.+)$/)?.[1] ?? '');
	useEffect(() => {
		if (!example) return;
		let isCurrent = true;
		setProblem(undefined);
		loadList(readAddress(example.repository))
			.then((list) => {
				if (!isCurrent) return;
				setWork({ list, draft: applyExample(startDraft(list), example) });
				// Going back leads to the showcase, and not to the example again
				location.replace(`#/configure/${list.address}`);
			})
			.catch((error) => isCurrent && setProblem(error));
		return () => {
			isCurrent = false;
		};
	}, [example, setWork]);

	const wanted = route.match(/^configure\/(.+)$/)?.[1];
	const isMissing = wanted !== undefined && work?.list.address !== wanted;
	useEffect(() => {
		if (!isMissing || !wanted) return;
		setProblem(undefined);
		openAddress(wanted).catch(setProblem);
	}, [isMissing, wanted, openAddress]);

	if (route === 'import' && bookmarks) {
		return (
			<Import
				bookmarks={bookmarks}
				onChange={setBookmarks}
				onContinue={async (markdown) => {
					const list = await describeList(markdown, 'local:README.md');
					// Going back to edit the list keeps what was already configured
					const draft =
						work && !work.list.address
							? {
									...work.draft,
									title:
										work.draft.title === work.list.title
											? list.title
											: work.draft.title,
								}
							: startDraft(list, theme);
					setWork({ list, draft });
					location.hash = '#/configure';
				}}
			/>
		);
	}

	if (route === 'showcase') {
		return <Showcase onAddress={(input) => openAddress(input)} />;
	}

	if (isMissing || example) {
		return (
			<main className="wide waiting">
				<Brand />
				{problem ? (
					<>
						<Problem error={problem} />
						<a href={example ? './examples' : '#/'}>
							{example ? 'Back to the showcase' : 'Choose another list'}
						</a>
					</>
				) : (
					<p>Loading {example?.repository ?? wanted}…</p>
				)}
			</main>
		);
	}

	if (route.startsWith('configure') && work) {
		return (
			<Configurator
				key={work.list.address ?? 'bookmarks'}
				list={work.list}
				draft={work.draft}
				onChange={(draft) => setWork({ ...work, draft })}
			/>
		);
	}

	return (
		<Start
			theme={theme}
			onTheme={setTheme}
			onAddress={(input) => openAddress(input, theme)}
			onBookmarks={(collection) => {
				// A list made from the previous file no longer matches
				if (work && !work.list.address) setWork(null);
				setBookmarks({ ...collection, title: 'My awesome list' });
				location.hash = '#/import';
			}}
		/>
	);
}
