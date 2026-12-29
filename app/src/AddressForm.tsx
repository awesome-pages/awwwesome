import { type FormEvent, useId, useState } from 'react';
import { Problem } from './parts';

export function AddressForm({
	title,
	button,
	hint = 'A repository, a folder or a .md file',
	address,
	onChange,
	onAddress,
}: {
	title: string;
	button: string;
	hint?: string;
	address: string;
	onChange(address: string): void;
	onAddress(input: string): Promise<void>;
}) {
	const id = useId();
	const [isLoading, setIsLoading] = useState(false);
	const [problem, setProblem] = useState<Error>();

	const load = async (event: FormEvent) => {
		event.preventDefault();
		setIsLoading(true);
		setProblem(undefined);
		try {
			await onAddress(address);
		} catch (error) {
			setProblem(error as Error);
		}
		setIsLoading(false);
	};

	return (
		<form className="panel" onSubmit={load}>
			<h2>
				<label htmlFor={id}>{title}</label>
			</h2>
			<input
				id={id}
				className="input mono"
				value={address}
				onChange={(event) => onChange(event.target.value)}
				placeholder="github.com/awesome-pages/awesome-list-tools"
				autoCapitalize="off"
				autoComplete="off"
				spellCheck={false}
				required
			/>
			{problem && <Problem error={problem} />}
			<div className="bar end">
				<span className="soft">{hint}</span>
				<button type="submit" className="button primary" disabled={isLoading}>
					{isLoading ? 'Loading…' : button}
				</button>
			</div>
		</form>
	);
}
