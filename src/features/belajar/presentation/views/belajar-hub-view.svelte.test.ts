import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import BelajarHubView from './belajar-hub-view.svelte';
import '../../../../routes/layout.css';

vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

afterEach(() => {
	if (mounted) {
		unmount(mounted);
		mounted = null;
	}
	target?.remove();
	target = null;
});

describe('BelajarHubView', () => {
	it('renders all 6 modules including Shadowing as active links', () => {
		target = document.createElement('div');
		document.body.appendChild(target);
		mounted = mount(BelajarHubView, { target });
		flushSync();

		expect(target.querySelector('a[href="/kotoba"]')).not.toBeNull();
		expect(target.querySelector('a[href="/kanji"]')).not.toBeNull();
		expect(target.querySelector('a[href="/bunpou"]')).not.toBeNull();
		expect(target.querySelector('a[href="/dokkai"]')).not.toBeNull();
		expect(target.querySelector('a[href="/choukai"]')).not.toBeNull();
		expect(target.querySelector('a[href="/shadowing"]')).not.toBeNull();

		const disabledButtons = target.querySelectorAll('button[disabled]');
		expect(disabledButtons.length).toBe(0);
	});
});
