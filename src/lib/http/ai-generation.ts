import { HttpError } from '$lib/http/http-error';

export interface GenerationMeta {
	requested_count: number;
	generated_count: number;
	valid_count: number;
}

export interface Generation<T> {
	data: T;
	meta: GenerationMeta;
}

export const aiLevels = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;

export const aiDifficulty = [
	{ value: 'mixed', label: 'Campuran' },
	{ value: 'easy', label: 'Mudah' },
	{ value: 'medium', label: 'Sedang' },
	{ value: 'hard', label: 'Sulit' }
] as const;

export function contentKey(value: string): string {
	return value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
}

export async function requestGeneration<T>(
	fetcher: typeof fetch,
	path: string,
	input: object,
	signal: AbortSignal
): Promise<Generation<T>> {
	let response: Response;
	try {
		response = await fetcher(path, {
			method: 'POST',
			headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
			signal
		});
	} catch (cause) {
		if (cause instanceof Error && cause.name === 'AbortError') throw cause;
		throw new HttpError(502, 'Gagal terhubung ke server.');
	}
	const payload = await response.json().catch(() => null);
	if (!response.ok || !payload?.success || !payload.data || !payload.meta) {
		throw new HttpError(
			response.ok ? 502 : response.status,
			payload?.error || 'Generasi AI gagal. Silakan coba lagi.'
		);
	}
	return payload;
}
