import { requestFetch } from '#request-fetch';

export interface JapaneseSpeechToken {
	token: string;
	region: string;
	expires_at: string;
}

function fallbackErrorMessage(status: number): string {
	if (status === 401) return 'Sesi berakhir. Silakan masuk kembali untuk memutar suara.';
	if (status === 429)
		return 'Terlalu banyak permintaan suara. Silakan tunggu sebentar lalu coba lagi.';
	if (status === 503) return 'Layanan suara sedang tidak tersedia. Silakan coba lagi nanti.';
	return 'Gagal menyiapkan suara. Silakan coba lagi.';
}

export async function getJapaneseSpeechToken(
	signal: AbortSignal,
	fetcher: typeof fetch = requestFetch
): Promise<JapaneseSpeechToken> {
	let response: Response;
	try {
		response = await fetcher('/api/v1/speech/token', {
			method: 'POST',
			cache: 'no-store',
			headers: { Accept: 'application/json' },
			signal
		});
	} catch (error) {
		if (signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
			throw error;
		}
		throw new Error('Gagal terhubung ke layanan suara. Periksa koneksi Anda lalu coba lagi.', {
			cause: error
		});
	}

	const body = await response.json().catch(() => null);
	if (!response.ok || !body?.success) {
		const message =
			(typeof body?.error === 'string' && body.error.trim()) ||
			(typeof body?.message === 'string' && body.message.trim()) ||
			fallbackErrorMessage(response.status);
		throw new Error(message);
	}

	const data = body.data as JapaneseSpeechToken | undefined;
	if (!data?.token || !data.region || !Number.isFinite(Date.parse(data.expires_at))) {
		throw new Error('Respons layanan suara tidak valid.');
	}

	return data;
}
