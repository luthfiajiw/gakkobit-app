import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export interface UnsubscribePageData {
	token: string | null;
	error: string | null;
}

export interface UnsubscribeActionResult {
	success: boolean;
	message: string | null;
	error: string | null;
}

export const load: PageServerLoad = ({ url }): UnsubscribePageData => {
	const token = url.searchParams.get('token')?.trim() ?? '';
	if (!token) {
		return {
			token: null,
			error: 'Tautan berhenti berlangganan tidak valid atau tidak lengkap.'
		};
	}

	return {
		token,
		error: null
	};
};

export const actions: Actions = {
	default: async ({ request, fetch }) => {
		const formData = await request.formData();
		const token = String(formData.get('token') ?? '').trim();
		if (!token) {
			return fail(400, {
				success: false,
				message: null,
				error: 'Tautan berhenti berlangganan tidak valid atau tidak lengkap.'
			} satisfies UnsubscribeActionResult);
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
				} satisfies UnsubscribeActionResult;
			}

			return fail(response.status >= 400 && response.status < 600 ? response.status : 400, {
				success: false,
				message: null,
				error:
					body.error ||
					body.message ||
					'Tautan berhenti berlangganan tidak valid atau sudah kedaluwarsa.'
			} satisfies UnsubscribeActionResult);
		} catch {
			return fail(502, {
				success: false,
				message: null,
				error: 'Gagal terhubung ke server. Silakan coba beberapa saat lagi.'
			} satisfies UnsubscribeActionResult);
		}
	}
};
