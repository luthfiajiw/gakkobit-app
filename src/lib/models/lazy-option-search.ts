export type AsyncSelectOption = { value: string; label: string };

// Some reference endpoints only return complete lists. Load once per editor, on demand.
export function createLazyOptionSearch(load: () => Promise<AsyncSelectOption[]>) {
	let pending: Promise<AsyncSelectOption[]> | undefined;

	return async (query: string) => {
		pending ??= load().catch((error) => {
			pending = undefined;
			throw error;
		});
		const options = await pending;
		const term = query.toLowerCase();
		return options
			.filter(({ value, label }) => `${value} ${label}`.toLowerCase().includes(term))
			.slice(0, 20);
	};
}
