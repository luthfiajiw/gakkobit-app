import { expect, it, vi } from 'vitest';
import { mount, unmount } from 'svelte';
import LevelUp from './activity-level-up.svelte';

const request = vi.hoisted(() => vi.fn());
vi.mock('$dependencies/activity.dependency', () => ({
	getActivityXpSummaryUseCase: { exec: request }
}));

it('uses the first total as baseline and celebrates a multi-level jump only once', async () => {
	const key = 'account-level:test-user';
	localStorage.removeItem(key);
	request
		.mockResolvedValueOnce({ account_level: { level: 3 } })
		.mockResolvedValue({ account_level: { level: 5 } });
	const app = mount(LevelUp, {
		target: document.body,
		props: { user: 'test-user', paused: false }
	});
	try {
		await vi.waitFor(() => expect(localStorage.getItem(key)).toBe('3'));
		expect(document.querySelector('dialog[open]')).toBeNull();
		window.dispatchEvent(new Event('activity:xp'));
		await vi.waitFor(() =>
			expect(document.querySelector('dialog[open]')?.textContent).toContain('3 → 5')
		);
		document.querySelector<HTMLButtonElement>('dialog button')!.click();
		window.dispatchEvent(new Event('activity:xp'));
		await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(3));
		expect(document.querySelector('dialog[open]')).toBeNull();
	} finally {
		await unmount(app);
		localStorage.removeItem(key);
	}
});
