import { HttpError } from '$lib/http/http-error';

export interface ApiErrorPayload {
	success?: boolean;
	error?: string;
	message?: string;
	code?: string;
	field_errors?: Record<string, string>;
}

export type ApiErrorFactory = (
	status: number,
	message: string,
	payload: ApiErrorPayload
) => Error;

export interface ApiClientConfig {
	basePath?: string;
	defaultErrorMessage?: string;
	networkErrorMessage?: string;
	credentials?: RequestCredentials;
	cache?: RequestCache;
	requireSuccessFlag?: boolean;
	invalidResponseMessage?: string;
	createError?: ApiErrorFactory;
	isHandledError?: (cause: unknown) => boolean;
}

export interface ApiRequestOptions extends RequestInit {
	defaultErrorMessage?: string;
}

const DEFAULT_ERROR_MESSAGE = 'Permintaan gagal. Silakan coba lagi.';
const DEFAULT_NETWORK_ERROR_MESSAGE = 'Gagal terhubung ke server.';

function defaultCreateError(status: number, message: string): Error {
	return new HttpError(status, message);
}

export function createApiClient(fetcher: typeof fetch, config: ApiClientConfig = {}) {
	const basePath = config.basePath ?? '';
	const defaultMessage = config.defaultErrorMessage ?? DEFAULT_ERROR_MESSAGE;
	const networkMessage = config.networkErrorMessage ?? DEFAULT_NETWORK_ERROR_MESSAGE;
	const createError = config.createError ?? defaultCreateError;
	const isHandledError =
		config.isHandledError ?? ((cause: unknown) => cause instanceof HttpError);

	return async function request<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
		const { defaultErrorMessage, headers: initHeaders, ...restOptions } = options;
		const headers = new Headers(initHeaders);
		if (!headers.has('Accept')) {
			headers.set('Accept', 'application/json');
		}
		if (typeof restOptions.body === 'string' && !headers.has('Content-Type')) {
			headers.set('Content-Type', 'application/json');
		}

		const requestInit: RequestInit = {
			...restOptions,
			headers
		};
		if (config.credentials !== undefined && requestInit.credentials === undefined) {
			requestInit.credentials = config.credentials;
		}
		if (config.cache !== undefined && requestInit.cache === undefined) {
			requestInit.cache = config.cache;
		}

		try {
			const response = await fetcher(`${basePath}${path}`, requestInit);
			if (response.status === 204) {
				return undefined as T;
			}

			const payload = (await response.json().catch(() => ({}))) as ApiErrorPayload;
			if (!response.ok) {
				throw createError(
					response.status,
					payload?.error || payload?.message || defaultErrorMessage || defaultMessage,
					payload
				);
			}

			if (config.requireSuccessFlag && !payload?.success) {
				throw createError(
					502,
					payload?.error ||
						payload?.message ||
						config.invalidResponseMessage ||
						defaultErrorMessage ||
						defaultMessage,
					payload
				);
			}

			return payload as T;
		} catch (cause) {
			if (isHandledError(cause)) throw cause;
			throw createError(502, networkMessage, {});
		}
	};
}

export function requestApi<T>(
	fetcher: typeof fetch,
	path: string,
	options: ApiRequestOptions = {},
	config: ApiClientConfig = {}
): Promise<T> {
	return createApiClient(fetcher, config)<T>(path, options);
}
