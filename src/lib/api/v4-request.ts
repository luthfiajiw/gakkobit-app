import { requestFetch } from '#request-fetch';

export class V4RequestError extends Error {
	constructor(public status: number, message: string) {
		super(message);
	}
}

export async function v4Request<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await requestFetch('/api/v1' + path, init);
	const payload = await response.json().catch(() => null);
	if (!response.ok || !payload?.success) {
		throw new V4RequestError(response.status, payload?.error ?? 'Data belum dapat dimuat.');
	}
	return payload.data as T;
}

export function jsonRequest(method: string, body: unknown): RequestInit {
	return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}
