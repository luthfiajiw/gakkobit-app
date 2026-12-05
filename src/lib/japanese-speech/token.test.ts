import { describe, expect, it, vi } from 'vitest';
import { getJapaneseSpeechToken } from './token';

describe('getJapaneseSpeechToken', () => {
	it('requests POST /api/v1/speech/token and returns token credentials', async () => {
		const tokenData = {
			token: 'azure-jwt-token',
			region: 'southeastasia',
			expires_at: '2026-12-05T15:00:00Z'
		};
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
			Response.json({
				success: true,
				message: 'ok',
				data: tokenData
			})
		);
		const abort = new AbortController();

		const result = await getJapaneseSpeechToken(abort.signal, fetcher);

		expect(result).toEqual(tokenData);
		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/speech/token',
			expect.objectContaining({
				method: 'POST',
				cache: 'no-store',
				headers: { Accept: 'application/json' },
				signal: abort.signal
			})
		);
	});

	it('surfaces Indonesian error messages for 503, 429, network, and invalid responses', async () => {
		const fetcher503 = vi
			.fn<typeof fetch>()
			.mockResolvedValue(Response.json({ success: false }, { status: 503 }));
		await expect(getJapaneseSpeechToken(new AbortController().signal, fetcher503)).rejects.toThrow(
			'tidak tersedia'
		);

		const fetcher429 = vi
			.fn<typeof fetch>()
			.mockResolvedValue(
				Response.json({ success: false, message: 'Batas permintaan tercapai.' }, { status: 429 })
			);
		await expect(getJapaneseSpeechToken(new AbortController().signal, fetcher429)).rejects.toThrow(
			'Batas permintaan tercapai.'
		);

		const fetcherNetwork = vi
			.fn<typeof fetch>()
			.mockRejectedValue(new TypeError('Failed to fetch'));
		await expect(
			getJapaneseSpeechToken(new AbortController().signal, fetcherNetwork)
		).rejects.toThrow('Gagal terhubung');

		const fetcherInvalid = vi.fn<typeof fetch>().mockResolvedValue(
			Response.json({
				success: true,
				data: { token: '', region: 'southeastasia', expires_at: 'invalid' }
			})
		);
		await expect(
			getJapaneseSpeechToken(new AbortController().signal, fetcherInvalid)
		).rejects.toThrow('tidak valid');
	});
});
