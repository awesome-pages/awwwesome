import { useCallback, useEffect, useState } from 'react';
import { themes } from '../../src';

/** What comes after "configure/": a list and, when it is known, a theme. */
export interface Target {
	address: string;
	theme?: string;
}

/** Such as "configure/owner/repository?theme=comic", which can be shared. */
export const routeTo = ({ address, theme }: Target) =>
	`configure/${address}${theme ? `?theme=${theme}` : ''}`;

export function readTarget(route: string): Target | undefined {
	const [, address, theme] =
		route.match(/^configure\/(.+?)(?:\?theme=([^?&]*))?$/) ?? [];
	if (!address) return undefined;
	// A theme that does not exist is the same as none
	return themes.some(({ name }) => name === theme)
		? { address, theme }
		: { address };
}

const readRoute = () => location.hash.replace(/^#\/?/, '');

/** The current route, and how to change it without a new step to go back. */
export function useRoute() {
	const [route, setRoute] = useState(readRoute);
	useEffect(() => {
		const update = () => {
			setRoute(readRoute());
			window.scrollTo(0, 0);
		};
		window.addEventListener('hashchange', update);
		return () => window.removeEventListener('hashchange', update);
	}, []);
	const replace = useCallback((next: string) => {
		history.replaceState(null, '', `#/${next}`);
		setRoute(next);
	}, []);
	return [route, replace] as const;
}
