import { useState } from 'react';
import { AddressForm } from './AddressForm';
import { countOf, demoOf, EXAMPLES, type Example } from './examples';
import { Footer, Header } from './parts';
import { routeTo } from './route';
import { titleOf } from './Start';

export function Showcase({
	onAddress,
}: {
	onAddress(input: string): Promise<void>;
}) {
	const [address, setAddress] = useState('');
	return (
		<>
			<header className="hero small">
				<div className="wide">
					<Header />
					<h1>Showcase</h1>
					<p>{EXAMPLES.length} real lists, each one in a different theme.</p>
				</div>
			</header>
			<main className="wide start">
				<ul className="showcase">
					{EXAMPLES.map((example) => (
						<Card key={example.repository} example={example} />
					))}
				</ul>
				<AddressForm
					title="See your list here"
					button="Preview my list"
					address={address}
					onChange={setAddress}
					onAddress={onAddress}
				/>
				<p className="soft">
					These are previews made from public lists. Except for Awesome List
					Tools, Awesome Click and Use and Awesome Pages, their authors have no
					connection with awwwesome.
				</p>
			</main>
			<Footer />
		</>
	);
}

function Card({ example }: { example: Example }) {
	const { repository, theme, title, site } = example;
	const demo = demoOf(theme);
	const route = `#/${routeTo({ address: repository, theme })}`;
	return (
		<li>
			<a className="shot" href={site ?? demo ?? route}>
				<img
					src={`./showcase/${theme}.jpg`}
					alt={`${title} with the ${titleOf(theme)} theme`}
					width="1200"
					height="750"
					loading="lazy"
				/>
			</a>
			<div className="bar">
				<div>
					<h2>{title}</h2>
					<p className="soft">
						{countOf(example).toLocaleString('en')} links · {titleOf(theme)}
					</p>
				</div>
				<div className="shortcuts">
					{site && (
						<a href={site} aria-label={`Open the site of ${title}`}>
							Open site
						</a>
					)}
					{demo && (
						<a href={demo} aria-label={`Open the demo of ${title}`}>
							Demo
						</a>
					)}
					<a href={route} aria-label={`Try ${title} with this theme`}>
						Try it
					</a>
					<a
						href={`https://github.com/${repository}`}
						aria-label={`${title} on GitHub`}
					>
						GitHub
					</a>
				</div>
			</div>
		</li>
	);
}
