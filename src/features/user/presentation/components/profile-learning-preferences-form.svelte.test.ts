import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { mount, unmount } from 'svelte';
import ProfileLearningPreferencesForm from './profile-learning-preferences-form.svelte';

vi.mock('$app/forms', () => ({ enhance: () => undefined }));

function mountPreferences() {
	const target = document.createElement('div');
	document.body.append(target);
	const app = mount(ProfileLearningPreferencesForm, {
		target,
		props: {
			profile: {
				id: 'user',
				email: 'learner@example.com',
				display_name: 'Learner',
				role: 'User',
				has_password: true,
				google_linked: false,
				timezone: 'Asia/Pontianak',
				timezone_manually_set: true,
				daily_new_limit: 10,
				daily_xp_goal: 20,
				email_reminder_enabled: true,
				email_reminder_hour: 19,
				sessions: []
			}
		}
	});
	return { app, target };
}

it('remembers muted celebrations on return and allows enabling sound again', async () => {
	const key = 'sound-effects:user';
	localStorage.removeItem(key);
	let view = mountPreferences();
	const sound = page.getByRole('switch', { name: 'Efek Suara' });
	try {
		await expect.element(sound).toBeChecked();
		await sound.click();
		await unmount(view.app);
		view.target.remove();
		view = mountPreferences();
		await expect.element(sound).not.toBeChecked();
		await sound.click();
		await expect.element(sound).toBeChecked();
	} finally {
		await unmount(view.app);
		view.target.remove();
		localStorage.removeItem(key);
	}
});

it('submits a chosen timezone and preserves midnight when the reminder is disabled', async () => {
	const { app, target } = mountPreferences();

	try {
		const timezone = page.getByRole('combobox', { name: /zona waktu/i });
		const hour = page.getByRole('combobox', { name: 'Pilih jam pengiriman pengingat email' });
		await expect.element(timezone).toHaveTextContent('Asia/Pontianak (Saat ini)');
		await timezone.click();
		await page.getByRole('option', { name: 'UTC', exact: true }).click();
		await hour.click();
		await page.getByRole('option', { name: '00:00 (waktu lokal)', exact: true }).click();
		await page.getByRole('switch', { name: 'Aktifkan pengingat email harian' }).click();
		await expect.element(hour).toBeDisabled();

		const formData = new FormData(target.querySelector('form')!);
		expect(formData.getAll('timezone')).toEqual(['UTC']);
		expect(formData.get('email_reminder_hour')).toBe('0');
		expect(formData.get('email_reminder_enabled')).toBe('false');
	} finally {
		await unmount(app);
		target.remove();
	}
});
