import { describe, expect, it, vi } from 'vitest';
import { unlinkGoogle, updatePreferences } from './user-profile-actions';
import { HttpError } from '$lib/http/http-error';
import type { RequestEvent } from '@sveltejs/kit';

const mockUnlinkExec = vi.fn();
const mockUpdatePreferencesExec = vi.fn();
vi.mock('$dependencies/user.dependency', () => ({
	updateUserProfileUseCase: { exec: vi.fn() },
	updateUserPreferencesUseCase: { exec: (...args: unknown[]) => mockUpdatePreferencesExec(...args) },
	changeUserPasswordUseCase: { exec: vi.fn() },
	revokeOtherSessionsUseCase: { exec: vi.fn() },
	requestLinkGoogleCodeUseCase: { exec: vi.fn() },
	verifyLinkGoogleCodeUseCase: { exec: vi.fn() },
	linkUserGoogleUseCase: { exec: vi.fn() },
	unlinkUserGoogleUseCase: { exec: (...args: unknown[]) => mockUnlinkExec(...args) }
}));

function createEvent(overrides: {
	user?: unknown;
	formData?: Record<string, string>;
}): RequestEvent {
	const fd = new FormData();
	if (overrides.formData) {
		for (const [k, v] of Object.entries(overrides.formData)) {
			fd.append(k, v);
		}
	}
	return {
		locals: {
			user: overrides.user !== undefined ? overrides.user : { id: 'u1', email: 'test@example.com' },
			session: { id: 's1' }
		},
		request: {
			formData: vi.fn().mockResolvedValue(fd)
		}
	} as unknown as RequestEvent;
}

describe('unlinkGoogle action', () => {
	it('returns 401 fail when user is not authenticated', async () => {
		const event = createEvent({ user: null });
		const result = await unlinkGoogle(event);
		expect(result).toMatchObject({
			status: 401,
			data: { error: 'Silakan masuk terlebih dahulu.' }
		});
	});

	it('returns 400 fail when current_password is missing', async () => {
		const event = createEvent({ formData: {} });
		const result = await unlinkGoogle(event);
		expect(result).toMatchObject({
			status: 400,
			data: { action: 'unlinkGoogle', error: 'Kata sandi saat ini harus diisi.' }
		});
	});

	it('returns 400 fail with upstream HttpError message when use case rejects', async () => {
		mockUnlinkExec.mockRejectedValueOnce(new HttpError(400, 'Kata sandi saat ini salah.'));
		const event = createEvent({ formData: { current_password: 'wrongpass' } });
		const result = await unlinkGoogle(event);

		expect(result).toMatchObject({
			status: 400,
			data: { action: 'unlinkGoogle', error: 'Kata sandi saat ini salah.' }
		});
	});

	it('returns success when usecase succeeds', async () => {
		mockUnlinkExec.mockResolvedValueOnce(undefined);
		const event = createEvent({ formData: { current_password: 'correctpass' } });
		const result = await unlinkGoogle(event);

		expect(mockUnlinkExec).toHaveBeenCalledWith({ current_password: 'correctpass' });
		expect(result).toEqual({
			success: true,
			action: 'unlinkGoogle',
			message: 'Tautan akun Google berhasil diputuskan.'
		});
	});
});

describe('updatePreferences action', () => {
	it('returns 401 fail when user is not authenticated', async () => {
		const event = createEvent({ user: null });
		const result = await updatePreferences(event);
		expect(result).toMatchObject({
			status: 401,
			data: { action: 'updatePreferences', error: 'Silakan masuk terlebih dahulu.' }
		});
	});

	it('returns 400 fail when daily_new_limit is out of 5..30 range', async () => {
		const event = createEvent({
			formData: {
				timezone: 'Asia/Jakarta',
				daily_new_limit: '3',
				daily_xp_goal: '20'
			}
		});
		const result = await updatePreferences(event);
		expect(result).toMatchObject({
			status: 400,
			data: { action: 'updatePreferences', error: 'Batas kata baru harian minimal 5.' }
		});
	});

	it('returns 400 fail when daily_xp_goal is not one of 10/20/50/100', async () => {
		const event = createEvent({
			formData: {
				timezone: 'Asia/Jakarta',
				daily_new_limit: '10',
				daily_xp_goal: '35'
			}
		});
		const result = await updatePreferences(event);
		expect(result).toMatchObject({
			status: 400,
			data: {
				action: 'updatePreferences',
				error: 'Target XP harian harus 10, 20, 50, atau 100.'
			}
		});
	});

	it('returns 400 fail when timezone is invalid IANA identifier', async () => {
		const event = createEvent({
			formData: {
				timezone: 'Mars/Olympus',
				daily_new_limit: '10',
				daily_xp_goal: '20'
			}
		});
		const result = await updatePreferences(event);
		expect(result).toMatchObject({
			status: 400,
			data: { action: 'updatePreferences', error: 'Zona waktu IANA tidak valid.' }
		});
	});

	it('returns 400 fail when email_reminder_hour is out of 0..23 range', async () => {
		const event = createEvent({
			formData: {
				timezone: 'Asia/Jakarta',
				daily_new_limit: '10',
				daily_xp_goal: '20',
				email_reminder_enabled: 'true',
				email_reminder_hour: '25'
			}
		});
		const result = await updatePreferences(event);
		expect(result).toMatchObject({
			status: 400,
			data: { action: 'updatePreferences', error: 'Jam pengingat email maksimal 23:00.' }
		});
	});

	it('returns success and passes normalized preferences including email reminder fields to use case', async () => {
		const updatedPrefs = {
			timezone: 'Asia/Makassar',
			timezone_manually_set: true,
			daily_new_limit: 15,
			daily_xp_goal: 50,
			email_reminder_enabled: false,
			email_reminder_hour: 21
		};
		mockUpdatePreferencesExec.mockResolvedValueOnce(updatedPrefs);
		const event = createEvent({
			formData: {
				timezone: 'Asia/Makassar',
				manual_timezone: 'true',
				daily_new_limit: '15',
				daily_xp_goal: '50',
				email_reminder_enabled: 'false',
				email_reminder_hour: '21'
			}
		});
		const result = await updatePreferences(event);

		expect(mockUpdatePreferencesExec).toHaveBeenCalledWith({
			timezone: 'Asia/Makassar',
			manual_timezone: true,
			daily_new_limit: 15,
			daily_xp_goal: 50,
			email_reminder_enabled: false,
			email_reminder_hour: 21
		});
		expect(result).toEqual({
			success: true,
			action: 'updatePreferences',
			message: 'Preferensi belajar berhasil disimpan.',
			preferences: updatedPrefs
		});
	});
});
