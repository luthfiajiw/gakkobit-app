import { requestFetch } from '#request-fetch';
import { createApiClient } from '$lib/http/api-client';
import { HttpError } from '$lib/http/http-error';

export class V4RequestError extends HttpError {
	constructor(status: number, message: string) {
		super(status, message);
		this.name = 'V4RequestError';
	}
}

export async function v4Request<T>(
	path: string,
	init?: RequestInit,
	fetcher: typeof fetch = requestFetch
): Promise<T> {
	const request = createApiClient(fetcher, {
		basePath: '/api/v1',
		defaultErrorMessage: 'Data belum dapat dimuat.',
		networkErrorMessage: 'Gagal terhubung ke server.',
		requireSuccessFlag: true,
		invalidResponseMessage: 'Data belum dapat dimuat.',
		createError: (status, message) => new V4RequestError(status, message),
		isHandledError: (cause) => cause instanceof V4RequestError
	});
	const payload = await request<{ success: boolean; data: T } | undefined>(path, init);
	return (payload?.data ?? undefined) as T;
}

export function jsonRequest(method: string, body: unknown): RequestInit {
	return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}
