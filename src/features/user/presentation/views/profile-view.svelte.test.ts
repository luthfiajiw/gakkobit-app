import { mount, unmount } from 'svelte';
import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import type { AccountLevel } from '$features/activity/domain/entities/activity.entity';
import type { UserProfileData } from '../../domain/entities/user-profile.entity';
import ProfileView from './profile-view.svelte';
import '../../../../routes/layout.css';

const route = vi.hoisted(() => ({ url: new URL('http://localhost/profile') }));
vi.mock('$app/state', () => ({ page: route }));
vi.mock('$app/navigation', () => ({ goto: vi.fn(), invalidateAll: vi.fn() }));
vi.mock('$app/paths', () => ({ assets: '', base: '', resolve: (path: string) => path }));
vi.mock('$app/forms', () => ({ enhance: vi.fn(), deserialize: vi.fn() }));
vi.mock('$env/dynamic/public', () => ({ env: {} }));

const profile: UserProfileData = {
	id: 'learner-1',
	display_name: 'Hana',
	email: 'hana@example.test',
	avatar_url: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/%3E',
	role: 'User',
	has_password: true,
	google_linked: false,
	timezone: 'Asia/Jakarta',
	timezone_manually_set: false,
	daily_new_limit: 20,
	daily_xp_goal: 20,
	email_reminder_enabled: false,
	email_reminder_hour: 8,
	sessions: []
};

const accountLevel: AccountLevel = {
	level: 5,
	current_level_min_xp: 400,
	next_level_min_xp: 550,
	current_xp: 60,
	required_xp: 150,
	remaining_xp: 90,
	progress_percentage: 40
};

it.each([1440, 375])('places account level below the avatar and name at %i px', async (width) => {
	route.url.search = '';
	const viewport = { width: innerWidth, height: innerHeight };
	await page.viewport(width, 800);
	const view = mount(ProfileView, {
		target: document.body,
		props: { data: { profile, accountLevel } }
	});
	try {
		const panel = page.getByRole('tabpanel', { name: 'Profil Saya' });
		const name = panel.getByRole('heading', { name: 'Hana' });
		const avatar = panel.getByRole('img', { name: 'Hana' });
		const progress = panel.getByRole('progressbar', { name: 'Progres level akun' });
		await expect.element(avatar).toBeVisible();
		await expect.element(panel.getByText('Level 5', { exact: true })).toBeVisible();
		await expect.element(progress).toHaveAttribute('aria-valuenow', '60');
		const card = name.element().closest('[data-slot=card]');
		expect(card?.contains(avatar.element())).toBe(true);
		expect(card?.contains(progress.element())).toBe(true);

		const avatarBounds = avatar.element().getBoundingClientRect();
		const editAvatarBounds = panel
			.getByRole('button', { name: 'Ubah Foto Profil' })
			.element()
			.getBoundingClientRect();
		expect(avatarBounds.width).toBeGreaterThan(editAvatarBounds.width * 2);
		const nameBounds = name.element().getBoundingClientRect();
		const progressBounds = progress.element().getBoundingClientRect();
		const levelHeading = panel.getByRole('heading', { name: 'Progres Level' }).element();
		const levelBounds = levelHeading.parentElement!.getBoundingClientRect();
		const presetBounds = panel
			.getByRole('button', { name: 'Pilih Preset Avatar Karakter' })
			.element()
			.getBoundingClientRect();
		expect(levelBounds.top).toBeGreaterThan(Math.max(avatarBounds.bottom, nameBounds.bottom));
		expect(levelBounds.left).toBe(presetBounds.left);
		expect(levelBounds.right).toBe(presetBounds.right);
		expect(progressBounds.left).toBeLessThan(avatarBounds.right);
		expect(progressBounds.right).toBeGreaterThan(avatarBounds.left);
		expect(progressBounds.right).toBeLessThan(width);
	} finally {
		await unmount(view);
		await page.viewport(viewport.width, viewport.height);
	}
});

it('keeps the identity card and preset action when level data is unavailable', async () => {
	route.url.search = '';
	const view = mount(ProfileView, { target: document.body, props: { data: { profile } } });
	try {
		await expect.element(page.getByRole('heading', { name: 'Hana' })).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Pilih Preset Avatar Karakter' }))
			.toBeVisible();
		expect(page.getByRole('progressbar', { name: 'Progres level akun' }).query()).toBeNull();
	} finally {
		await unmount(view);
	}
});

it('does not show the level on the security tab and keeps the privacy link available', async () => {
	route.url.search = '?tab=security';
	const view = mount(ProfileView, {
		target: document.body,
		props: { data: { profile, accountLevel } }
	});
	try {
		await expect.element(page.getByRole('tabpanel', { name: 'Keamanan & Akun' })).toBeVisible();
		expect(page.getByRole('progressbar', { name: 'Progres level akun' }).query()).toBeNull();
		await expect
			.element(page.getByRole('link', { name: 'Privasi profil publik' }))
			.toHaveAttribute('href', '/profile/social');
	} finally {
		await unmount(view);
	}
});
