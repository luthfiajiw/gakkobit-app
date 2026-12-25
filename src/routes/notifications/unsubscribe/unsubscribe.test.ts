import { isActionFailure } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import { actions, load } from './+page.server';

function runLoad(search: string) {
	const url = new URL(`https://app.example.test/notifications/unsubscribe${search}`);
	return load({ url } as unknown as Parameters<typeof load>[0]);
}

function runAction(token: string, fetchImpl: typeof globalThis.fetch) {
	const formData = new FormData();
	if (token) formData.set('token', token);
	const request = new Request('https://app.example.test/notifications/unsubscribe', {
		method: 'POST',
		body: formData
	});
	return actions.default({ request, fetch: fetchImpl } as unknown as Parameters<
		typeof actions.default
	>[0]);
}

describe('notifications/unsubscribe +page.server.ts', () => {
	it('returns an invalid error on GET load when token is missing', () => {
		const result = runLoad('');
		expect(result).toEqual({
			token: null,
			error: 'Tautan berhenti berlangganan tidak valid atau tidak lengkap.'
		});
	});

	it('returns the token on GET load without performing any state-changing POST', () => {
		const result = runLoad('?token=valid-hmac-token');
		expect(result).toEqual({
			token: 'valid-hmac-token',
			error: null
		});
	});

	it('returns 400 failure without calling fetch when submitted token is missing', async () => {
		const mockFetch = vi.fn<typeof globalThis.fetch>();
		const result = await runAction('', mockFetch);

		expect(mockFetch).not.toHaveBeenCalled();
		expect(isActionFailure(result)).toBe(true);
		if (isActionFailure(result)) {
			expect(result.status).toBe(400);
			expect(result.data).toEqual({
				success: false,
				message: null,
				error: 'Tautan berhenti berlangganan tidak valid atau tidak lengkap.'
			});
		}
	});

	it('posts token to /api/v1/notifications/unsubscribe on POST action and returns success message', async () => {
		const mockFetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
			Response.json({
				success: true,
				message: 'Pengingat email harian berhasil dinonaktifkan.'
			})
		);
		const result = await runAction('valid-hmac-token', mockFetch);

		expect(mockFetch).toHaveBeenCalledWith(
			'/api/v1/notifications/unsubscribe',
			expect.objectContaining({
				method: 'POST',
				body: JSON.stringify({ token: 'valid-hmac-token' })
			})
		);
		expect(result).toEqual({
			success: true,
			message: 'Pengingat email harian berhasil dinonaktifkan.',
			error: null
		});
	});

	it('returns backend error message when token is expired or tampered (400)', async () => {
		const mockFetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
			Response.json(
				{
					success: false,
					error: 'Tautan berhenti berlangganan tidak valid atau sudah kedaluwarsa.'
				},
				{ status: 400 }
			)
		);
		const result = await runAction('bad-token', mockFetch);

		expect(isActionFailure(result)).toBe(true);
		if (isActionFailure(result)) {
			expect(result.status).toBe(400);
			expect(result.data).toEqual({
				success: false,
				message: null,
				error: 'Tautan berhenti berlangganan tidak valid atau sudah kedaluwarsa.'
			});
		}
	});

	it('handles network failures gracefully with 502 action failure', async () => {
		const mockFetch = vi.fn<typeof globalThis.fetch>().mockRejectedValue(new Error('ECONNREFUSED'));
		const result = await runAction('valid-token', mockFetch);

		expect(isActionFailure(result)).toBe(true);
		if (isActionFailure(result)) {
			expect(result.status).toBe(502);
			expect(result.data).toEqual({
				success: false,
				message: null,
				error: 'Gagal terhubung ke server. Silakan coba beberapa saat lagi.'
			});
		}
	});
});
