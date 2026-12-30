import { useEffect, useState } from 'react';
import { readAddress } from './address';
import { Configurator } from './Configurator';
import { type Draft, startDraft } from './draft';
import { applyExample, findExample } from './examples';
import { type Bookmarks, Import } from './Import';
import { describeList, type List, loadList } from './list';
import { Brand, Problem } from './parts';
import { readTarget, routeTo, useRoute } from './route';
import { Showcase } from './Showcase';
import { Start } from './Start';
import { useSession } from './useSession';

interface Work {
	list: List;
	draft: Draft;
}

const routeOf = ({ list, draft }: Work) =>
	routeTo({ address: list.address ?? '', theme: draft.theme });

async function loadWork(input: string, theme?: string | null): Promise<Work> {
	const list = await loadList(readAddress(input));
	const draft = startDraft(list, theme);
	const example = findExample(draft.theme);
	// The same as in the picture of the showcase
	return example?.repository === list.address && !list.existing
		? { list, draft: applyExample(draft, example) }
		: { list, draft };
}

/**
 * Routes: "", "showcase", "import", "configure", for bookmarks, and
 * "configure/<address>?theme=<theme>". "example/<theme>" leads to the last one.
 */
export function App() {
	const [route, replace] = useRoute();
	const [bookmarks, setBookmarks] = useSession<Bookmarks | null>(
		'bookmarks',
		null,
	);
	const [work, setWork] = useSession<Work | null>('work', null);
	const [problem, setProblem] = useState<Error>();

	/** Chosen in the first page, before there is a list */
	const [theme, setTheme] = useState<string | null>(null);

	const openAddress = async (input: string, theme?: string | null) => {
		const next = await loadWork(input, theme);
		setWork(next);
		location.hash = `#/${routeOf(next)}`;
	};

	const example = findExample(route.match(/^example\/(.+)$/)?.[1] ?? '');
	useEffect(() => {
		if (!example) return;
		const { repository: address, theme } = example;
		replace(routeTo({ address, theme }));
	}, [example, replace]);

	const target = readTarget(route);
	const wanted = target?.address;
	const wantedTheme = target?.theme;
	const isMissing = wanted !== undefined && work?.list.address !== wanted;
	useEffect(() => {
		if (!isMissing || !wanted) return;
		let isCurrent = true;
		setProblem(undefined);
		loadWork(wanted, wantedTheme)
			.then((next) => {
				if (!isCurrent) return;
				setWork(next);
				replace(routeOf(next));
			})
			.catch((error) => isCurrent && setProblem(error));
		return () => {
			isCurrent = false;
		};
	}, [isMissing, wanted, wantedTheme, setWork, replace]);

	// The list was already open: the link only changes its theme
	const isOpen = wanted !== undefined && !isMissing;
	useEffect(() => {
		if (!isOpen || !work || wantedTheme === work.draft.theme) return;
		if (wantedTheme) {
			setWork({ ...work, draft: { ...work.draft, theme: wantedTheme } });
		} else {
			replace(routeOf(work));
		}
	}, [isOpen, work, wantedTheme, setWork, replace]);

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
						<a href="#/">Choose another list</a>
					</>
				) : (
					<p>Loading {wanted}…</p>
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
				onChange={(draft) => {
					const next = { ...work, draft };
					setWork(next);
					// The address in the browser can always be shared
					if (work.list.address && draft.theme !== work.draft.theme) {
						replace(routeOf(next));
					}
				}}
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
