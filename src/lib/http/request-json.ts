import { requestApi } from '$lib/http/api-client';

export function requestJson<T>(
	fetcher: typeof fetch,
	path: string,
	options: RequestInit = {},
	defaultErrorMessage = 'Permintaan gagal. Silakan coba lagi.'
): Promise<T> {
	return requestApi<T>(fetcher, path, options, {
		defaultErrorMessage,
		networkErrorMessage: 'Gagal terhubung ke server.'
	});
}
