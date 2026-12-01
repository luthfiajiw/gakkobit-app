import { describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

function runLoad(search: string, fetchImpl: typeof globalThis.fetch) {
	const url = new URL(`https://app.example.test/notifications/unsubscribe${search}`);
	return load({ url, fetch: fetchImpl } as unknown as Parameters<typeof load>[0]);
}

describe('notifications/unsubscribe +page.server.ts', () => {
	it('returns an invalid error without calling fetch when token is missing', async () => {
		const mockFetch = vi.fn<typeof globalThis.fetch>();
		const result = await runLoad('', mockFetch);

		expect(mockFetch).not.toHaveBeenCalled();
		expect(result).toEqual({
			success: false,
			message: null,
			error: 'Tautan berhenti berlangganan tidak valid atau tidak lengkap.'
		});
	});

	it('posts token to /api/v1/notifications/unsubscribe and returns success message', async () => {
		const mockFetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
			Response.json({
				success: true,
				message: 'Pengingat email harian berhasil dinonaktifkan.'
			})
		);
		const result = await runLoad('?token=valid-hmac-token', mockFetch);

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
		const result = await runLoad('?token=bad-token', mockFetch);

		expect(result).toEqual({
			success: false,
			message: null,
			error: 'Tautan berhenti berlangganan tidak valid atau sudah kedaluwarsa.'
		});
	});

	it('handles network failures gracefully', async () => {
		const mockFetch = vi.fn<typeof globalThis.fetch>().mockRejectedValue(new Error('ECONNREFUSED'));
		const result = await runLoad('?token=valid-token', mockFetch);

		expect(result).toEqual({
			success: false,
			message: null,
			error: 'Gagal terhubung ke server. Silakan coba beberapa saat lagi.'
		});
	});
});
