export const CONFIG_FILE = 'awwwesome.yml';

/** GitHub needs the real name of the branch: "HEAD" is not accepted there. */
export async function findBranch(repository: string): Promise<string> {
	try {
		const answer = await fetch(`https://api.github.com/repos/${repository}`);
		if (answer.ok) return (await answer.json()).default_branch;
	} catch {}
	// The API limits requests by network, and the files do not
	for (const branch of ['main', 'master']) {
		const answer = await fetch(
			`https://raw.githubusercontent.com/${repository}/${branch}/README.md`,
			{ method: 'HEAD' },
		).catch(() => null);
		if (answer?.ok) return branch;
	}
	return 'main';
}

/**
 * Page of GitHub that adds the file, already filled in. An existing file opens
 * as it is, because GitHub only accepts the content of new ones. Those who
 * cannot write to the repository are offered a fork and a pull request.
 */
export function addressToAdd(
	repository: string,
	branch: string,
	yaml: string,
	exists: boolean,
): string {
	return exists
		? `https://github.com/${repository}/edit/${encodePath(branch)}/${CONFIG_FILE}`
		: addressToCreate(repository, branch, CONFIG_FILE, yaml);
}

const encodePath = (path: string) =>
	path.split('/').map(encodeURIComponent).join('/');

export function addressToCreate(
	repository: string,
	branch: string,
	file: string,
	content: string,
): string {
	const query = new URLSearchParams({ filename: file, value: content });
	return `https://github.com/${repository}/new/${encodePath(branch)}?${query}`;
}

export const pagesSettings = (repository: string) =>
	`https://github.com/${repository}/settings/pages`;

/** Where GitHub Pages publishes, unless the owner has a domain. */
export function siteAddress(repository: string): string {
	const [owner = '', name = ''] = repository.toLowerCase().split('/');
	const host = `${owner}.github.io`;
	return `https://${host}/${name === host ? '' : `${repository.split('/')[1]}/`}`;
}
