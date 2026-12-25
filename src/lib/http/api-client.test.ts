import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './api-client';
import { HttpError } from './http-error';

describe('createApiClient', () => {
	it('sets Accept header without forcing Content-Type on GET or FormData requests', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValue(Response.json({ success: true, data: [] }));
		const request = createApiClient(fetcher);

		await request('/api/v1/items');
		const getHeaders = new Headers(fetcher.mock.calls[0][1]?.headers);
		expect(getHeaders.get('accept')).toBe('application/json');
		expect(getHeaders.has('content-type')).toBe(false);

		const formData = new FormData();
		formData.append('name', 'test');
		await request('/api/v1/upload', { method: 'POST', body: formData });
		const uploadHeaders = new Headers(fetcher.mock.calls[1][1]?.headers);
		expect(uploadHeaders.get('accept')).toBe('application/json');
		expect(uploadHeaders.has('content-type')).toBe(false);
	});

	it('sets Content-Type application/json automatically for string bodies', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValue(Response.json({ success: true, data: { id: '1' } }));
		const request = createApiClient(fetcher, { basePath: '/api/v1' });

		await request('/items', { method: 'POST', body: JSON.stringify({ title: 'A' }) });
		expect(fetcher.mock.calls[0][0]).toBe('/api/v1/items');
		const headers = new Headers(fetcher.mock.calls[0][1]?.headers);
		expect(headers.get('content-type')).toBe('application/json');
	});

	it('returns undefined on 204 No Content', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValue(new Response(null, { status: 204 }));
		const request = createApiClient(fetcher);

		await expect(request('/api/v1/items/1', { method: 'DELETE' })).resolves.toBeUndefined();
	});

	it('throws HttpError with upstream message and maps network errors to 502', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValueOnce(Response.json({ error: 'Tidak ditemukan' }, { status: 404 }))
			.mockRejectedValueOnce(new Error('ECONNREFUSED'));
		const request = createApiClient(fetcher);

		await expect(request('/api/v1/missing')).rejects.toMatchObject({
			name: 'HttpError',
			status: 404,
			message: 'Tidak ditemukan'
		});
		await expect(request('/api/v1/down')).rejects.toSatisfy(
			(err: unknown) => err instanceof HttpError && err.status === 502
		);
	});

	it('supports custom domain error factories and requireSuccessFlag', async () => {
		class CustomError extends HttpError {
			constructor(
				status: number,
				message: string,
				public readonly fieldErrors: Record<string, string>
			) {
				super(status, message);
				this.name = 'CustomError';
			}
		}

		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValueOnce(
				Response.json({ error: 'Validasi gagal', field_errors: { title: 'Wajib' } }, { status: 422 })
			)
			.mockResolvedValueOnce(Response.json({ success: false, data: null }));

		const request = createApiClient(fetcher, {
			requireSuccessFlag: true,
			invalidResponseMessage: 'Respons tidak valid.',
			createError: (status, message, payload) =>
				new CustomError(status, message, payload.field_errors ?? {}),
			isHandledError: (cause) => cause instanceof CustomError
		});

		await expect(request('/api/v1/test')).rejects.toMatchObject({
			name: 'CustomError',
			status: 422,
			message: 'Validasi gagal',
			fieldErrors: { title: 'Wajib' }
		});
		await expect(request('/api/v1/test')).rejects.toMatchObject({
			name: 'CustomError',
			status: 502,
			message: 'Respons tidak valid.'
		});
	});
});
