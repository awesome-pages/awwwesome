import type { ReactNode } from 'react';
import { download } from './files';
import {
	addressToAdd,
	addressToCreate,
	CONFIG_FILE,
	pagesSettings,
	siteAddress,
} from './github';
import type { List } from './list';
import { CopyButton, Panel } from './parts';
import { WORKFLOW_FILE, writeWorkflow } from './workflow';

/** What is missing for the list to become a site, in the order to do it. */
export function PublishPanel({
	list,
	yaml,
	onClose,
}: {
	list: List;
	yaml: string;
	onClose(): void;
}) {
	return (
		<Panel title="Publish your site" onClose={onClose}>
			{list.repository && list.branch ? (
				<StepsOnGitHub
					list={list}
					repository={list.repository}
					branch={list.branch}
					yaml={yaml}
				/>
			) : (
				<StepsWithFiles list={list} yaml={yaml} />
			)}
		</Panel>
	);
}

const PAGES = (
	<>
		In <strong>Source</strong>, choose <strong>GitHub Actions</strong>.
	</>
);

function StepsOnGitHub({
	list,
	repository,
	branch,
	yaml,
}: {
	list: List;
	repository: string;
	branch: string;
	yaml: string;
}) {
	const file = list.workflow?.file ?? WORKFLOW_FILE;
	const workflow = writeWorkflow({ branch, list: list.path, file });
	const address = siteAddress(repository);
	return (
		<>
			<ol className="steps">
				<Step title="Turn on GitHub Pages" text={PAGES}>
					<GitHubLink href={pagesSettings(repository)}>
						Open settings
					</GitHubLink>
				</Step>
				<Step
					title={`${list.hasFile ? 'Update' : 'Add'} ${CONFIG_FILE}`}
					text={
						list.hasFile
							? 'The button copies the new file. In GitHub, replace everything with it and commit.'
							: 'The look of your site. It is already filled in: just commit.'
					}
				>
					<GitHubLink
						href={addressToAdd(repository, branch, yaml, Boolean(list.hasFile))}
						onClick={() => {
							if (list.hasFile) {
								navigator.clipboard?.writeText(yaml).catch(() => {});
							}
						}}
					>
						{list.hasFile ? 'Copy and open' : 'Add file'}
					</GitHubLink>
				</Step>
				<Step
					title="Add the GitHub Action"
					text="It publishes the site now and after every change to the list. Also filled in: just commit."
				>
					<GitHubLink
						href={addressToCreate(repository, branch, file, workflow)}
					>
						Add file
					</GitHubLink>
				</Step>
			</ol>
			<p className="soft">
				About a minute after the last step, the site is at{' '}
				<a href={address} target="_blank" rel="noopener">
					{address.replace('https://', '')}
				</a>
				. If the list is not yours, GitHub offers to suggest each file to the
				owner, who turns on Pages.
			</p>
		</>
	);
}

/** Lists that are not in a repository yet. */
function StepsWithFiles({ list, yaml }: { list: List; yaml: string }) {
	const workflow = writeWorkflow({ list: list.path });
	return (
		<ol className="steps">
			{!list.address && (
				<Step
					title="README.md"
					text="Your list. Save it in a repository of GitHub."
				>
					<FileButtons name="README.md" text={list.markdown} />
				</Step>
			)}
			<Step
				title={CONFIG_FILE}
				text={
					list.address
						? 'The look of your site. Save it in a repository of yours. The list can stay where it is.'
						: 'The look of your site. Save it beside the README.'
				}
			>
				<FileButtons name={CONFIG_FILE} text={yaml} />
			</Step>
			<Step
				title="Turn on GitHub Pages"
				text={<>In the settings of the repository, open Pages. {PAGES}</>}
			/>
			<Step
				title="site.yml"
				text={
					<>
						The GitHub Action that publishes the site. Save it as{' '}
						<span className="mono">{WORKFLOW_FILE}</span>.
					</>
				}
			>
				<FileButtons name="site.yml" text={workflow} />
			</Step>
		</ol>
	);
}

function Step({
	title,
	text,
	children,
}: {
	title: string;
	text: ReactNode;
	children?: ReactNode;
}) {
	return (
		<li>
			<div>
				<h3>{title}</h3>
				<p className="soft">{text}</p>
			</div>
			{children && <div className="actions">{children}</div>}
		</li>
	);
}

function GitHubLink({
	href,
	onClick,
	children,
}: {
	href: string;
	onClick?(): void;
	children: ReactNode;
}) {
	return (
		<a
			className="button"
			href={href}
			target="_blank"
			rel="noopener"
			onClick={onClick}
		>
			{children} <span aria-hidden="true">↗</span>
		</a>
	);
}

function FileButtons({ name, text }: { name: string; text: string }) {
	return (
		<>
			<button
				type="button"
				className="button"
				aria-label={`Download ${name}`}
				onClick={() =>
					download(
						name,
						text,
						name.endsWith('.md') ? 'text/markdown' : 'application/yaml',
					)
				}
			>
				Download
			</button>
			<CopyButton text={text} />
		</>
	);
}
