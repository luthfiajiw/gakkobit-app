import { z } from 'zod';

export const updateProfileSchema = z.object({
	display_name: z
		.string()
		.trim()
		.min(1, 'Nama tampilan tidak boleh kosong.')
		.max(120, 'Nama tampilan maksimal 120 karakter.'),
	avatar_url: z.string().nullable().optional()
});

export const changePasswordSchema = z
	.object({
		current_password: z.string().optional(),
		new_password: z.string().min(8, 'Kata sandi baru minimal 8 karakter.'),
		confirm_password: z.string().min(1, 'Konfirmasi kata sandi harus diisi.')
	})
	.refine((data) => data.new_password === data.confirm_password, {
		message: 'Konfirmasi kata sandi tidak cocok.',
		path: ['confirm_password']
	});

export const verifyCodeSchema = z.object({
	code: z
		.string()
		.trim()
		.regex(/^\d{6}$/, 'Kode verifikasi harus berupa 6 digit angka.')
});

export const linkGoogleSchema = z.object({
	id_token: z.string().trim().min(1, 'Token Google tidak boleh kosong.'),
	verification_token: z.string().trim().min(1, 'Token verifikasi email tidak boleh kosong.')
});

export const unlinkGoogleSchema = z.object({
	current_password: z.string().min(1, 'Kata sandi saat ini harus diisi.')
});

export const DAILY_XP_GOAL_OPTIONS = [10, 20, 50, 100] as const;

export function isValidIanaTimezone(value: string): boolean {
	try {
		Intl.DateTimeFormat(undefined, { timeZone: value });
		return true;
	} catch {
		return false;
	}
}

export const updatePreferencesSchema = z.object({
	timezone: z
		.string()
		.trim()
		.min(1, 'Zona waktu tidak boleh kosong.')
		.max(64, 'Zona waktu terlalu panjang.')
		.refine(isValidIanaTimezone, 'Zona waktu IANA tidak valid.'),
	manual_timezone: z.boolean().optional(),
	daily_new_limit: z.coerce
		.number({ error: 'Batas kata baru harian harus berupa angka.' })
		.int('Batas kata baru harian harus berupa bilangan bulat.')
		.min(5, 'Batas kata baru harian minimal 5.')
		.max(30, 'Batas kata baru harian maksimal 30.'),
	daily_xp_goal: z.coerce
		.number({ error: 'Target XP harian harus berupa angka.' })
		.int('Target XP harian harus berupa bilangan bulat.')
		.refine(
			(value): value is (typeof DAILY_XP_GOAL_OPTIONS)[number] =>
				(DAILY_XP_GOAL_OPTIONS as readonly number[]).includes(value),
			'Target XP harian harus 10, 20, 50, atau 100.'
		),
	email_reminder_enabled: z.boolean().optional(),
	email_reminder_hour: z.coerce
		.number({ error: 'Jam pengingat email harus berupa angka.' })
		.int('Jam pengingat email harus berupa bilangan bulat.')
		.min(0, 'Jam pengingat email minimal 00:00.')
		.max(23, 'Jam pengingat email maksimal 23:00.')
		.optional()
});
