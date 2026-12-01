import type { PageServerLoad } from './$types';

export interface UnsubscribePageResult {
	success: boolean;
	message: string | null;
	error: string | null;
}

export const load: PageServerLoad = async ({ url, fetch }): Promise<UnsubscribePageResult> => {
	const token = url.searchParams.get('token')?.trim() ?? '';
	if (!token) {
		return {
			success: false,
			message: null,
			error: 'Tautan berhenti berlangganan tidak valid atau tidak lengkap.'
		};
	}

	try {
		const response = await fetch('/api/v1/notifications/unsubscribe', {
			method: 'POST',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ token })
		});

		const body = (await response.json().catch(() => ({}))) as {
			success?: boolean;
			message?: string;
			error?: string;
		};

		if (response.ok && body.success !== false) {
			return {
				success: true,
				message: body.message || 'Pengingat email harian berhasil dinonaktifkan.',
				error: null
			};
		}

		return {
			success: false,
			message: null,
			error:
				body.error ||
				body.message ||
				'Tautan berhenti berlangganan tidak valid atau sudah kedaluwarsa.'
		};
	} catch {
		return {
			success: false,
			message: null,
			error: 'Gagal terhubung ke server. Silakan coba beberapa saat lagi.'
		};
	}
};
