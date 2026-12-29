import { isRemote } from '../../src/remote';
import { CONFIG_FILE } from './github';

const FOLDER = '.github/workflows';
export const WORKFLOW_FILE = `${FOLDER}/site.yml`;
/** For repositories where another workflow already has the usual name */
export const OTHER_WORKFLOW_FILE = `${FOLDER}/awwwesome.yml`;

export const usesAction = (workflow: string) =>
	/uses:\s*['"]?awesome-pages\/awwwesome@/.test(workflow);

/** Filters of GitHub read some characters as patterns. */
const pattern = (path: string) => {
	const escaped = path.replace(/[*?+![\]\\]/g, '\\$&');
	return /^[\w./-]+$/.test(escaped) ? escaped : JSON.stringify(escaped);
};

/** The workflow that publishes the site each time that the list changes. */
export function writeWorkflow({
	branch = 'main',
	list = 'README.md',
	file = WORKFLOW_FILE,
}: {
	branch?: string;
	/** The file with the list, which can be a full address */
	list?: string;
	file?: string;
} = {}): string {
	const isElsewhere = isRemote(list);
	const paths = [...(isElsewhere ? [] : [list]), CONFIG_FILE, file]
		.map(pattern)
		.join(', ');
	// Nothing tells GitHub that a file in another place has changed
	const schedule = isElsewhere ? "  schedule:\n    - cron: '17 5 * * *'\n" : '';
	return `name: Site
on:
  push:
    branches: [${pattern(branch)}]
    paths: [${paths}]
  pull_request:
    paths: [${paths}]
${schedule}  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: site-\${{ github.ref }}

jobs:
  site:
    runs-on: ubuntu-latest
    environment: \${{ github.event_name != 'pull_request' && 'github-pages' || '' }}
    steps:
      - uses: actions/checkout@v7
      - uses: awesome-pages/awwwesome@v0
`;
}
