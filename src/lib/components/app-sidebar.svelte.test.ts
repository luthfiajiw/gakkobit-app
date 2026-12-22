import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page as browserPage } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Fixture from './app-sidebar.test-fixture.svelte';
import { SIDEBAR_OPEN_COOKIE, SIDEBAR_STORAGE_KEY } from './ui/sidebar/constants.js';
import '../../routes/layout.css';

const navigationMock = vi.hoisted(() => ({
	goto: vi.fn<(href: string) => Promise<void>>()
}));

const routeState = $state({
	url: new URL('http://localhost/'),
	data: { user: { role: 'Admin' } },
	to: null as { url: URL } | null
});

vi.mock('$app/state', () => ({
	page: {
		get url() {
			return routeState.url;
		},
		get data() {
			return routeState.data;
		}
	},
	navigating: {
		get to() {
			return routeState.to;
		}
	}
}));

vi.mock('$app/navigation', () => ({
	goto: (href: string) => navigationMock.goto(href)
}));

vi.mock('$app/paths', () => ({
	resolve: (pathname: string) => pathname
}));

async function withSidebar(open: boolean, check: (container: HTMLElement) => Promise<void>) {
	const view = await render(Fixture, { open });
	try {
		await check(view.container);
	} finally {
		await view.unmount();
	}
}

function waitForSidebarState(container: HTMLElement, state: 'expanded' | 'collapsed') {
	return vi.waitFor(() => {
		expect(container.querySelector('[data-slot="sidebar"]')?.getAttribute('data-state')).toBe(
			state
		);
	});
}

function clickSidebarTrigger(container: HTMLElement) {
	container.querySelector<HTMLButtonElement>('[data-slot="sidebar-trigger"]')!.click();
}

const sidebarCookie = () =>
	document.cookie.split('; ').find((entry) => entry.startsWith(`${SIDEBAR_OPEN_COOKIE}=`));

describe('AppSidebar', () => {
	let savedPreference: string | null;
	let savedCookie: string | undefined;

	beforeEach(() => {
		savedPreference = localStorage.getItem(SIDEBAR_STORAGE_KEY);
		localStorage.removeItem(SIDEBAR_STORAGE_KEY);
		savedCookie = sidebarCookie();
		document.cookie = `${SIDEBAR_OPEN_COOKIE}=; Path=/; Max-Age=0`;
		routeState.url = new URL('http://localhost/');
		routeState.data = { user: { role: 'Admin' } };
		routeState.to = null;
		navigationMock.goto.mockReset();
		navigationMock.goto.mockImplementation(async (href: string) => {
			routeState.url = new URL(href, 'http://localhost');
		});
	});

	afterEach(() => {
		document.cookie = savedCookie
			? `${savedCookie}; Path=/; SameSite=Lax`
			: `${SIDEBAR_OPEN_COOKIE}=; Path=/; Max-Age=0`;
		if (savedPreference === null) {
			localStorage.removeItem(SIDEBAR_STORAGE_KEY);
		} else {
			localStorage.setItem(SIDEBAR_STORAGE_KEY, savedPreference);
		}
	});

	it('persists and restores both desktop sidebar states across mounts', async () => {
		await browserPage.viewport(1280, 800);

		await withSidebar(false, async (container) => {
			await waitForSidebarState(container, 'collapsed');
			expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBeNull();

			clickSidebarTrigger(container);
			await waitForSidebarState(container, 'expanded');
			expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe('true');
		});

		await withSidebar(false, async (container) => {
			await waitForSidebarState(container, 'expanded');

			clickSidebarTrigger(container);
			await waitForSidebarState(container, 'collapsed');
			expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe('false');
		});

		await withSidebar(true, (container) => waitForSidebarState(container, 'collapsed'));
	});

	it('keeps the supplied desktop state when the saved preference is invalid', async () => {
		await browserPage.viewport(1280, 800);
		localStorage.setItem(SIDEBAR_STORAGE_KEY, 'invalid');

		await withSidebar(true, async (container) => {
			await waitForSidebarState(container, 'expanded');
			expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe('invalid');
		});
	});

	it('toggles the desktop sidebar even when preference storage is blocked', async () => {
		await browserPage.viewport(1280, 800);
		const { getItem, setItem } = Storage.prototype;
		const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (
			this: Storage,
			key
		) {
			if (key === SIDEBAR_STORAGE_KEY) throw new DOMException('Storage blocked', 'SecurityError');
			return getItem.call(this, key);
		});
		const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
			this: Storage,
			key,
			value
		) {
			if (key === SIDEBAR_STORAGE_KEY) throw new DOMException('Storage blocked', 'SecurityError');
			setItem.call(this, key, value);
		});

		try {
			await withSidebar(false, async (container) => {
				await waitForSidebarState(container, 'collapsed');
				clickSidebarTrigger(container);
				await waitForSidebarState(container, 'expanded');
			});
		} finally {
			write.mockRestore();
			read.mockRestore();
		}
	});

	it('closes the mobile sidebar whenever the route changes', async () => {
		await browserPage.viewport(390, 844);
		const view = await render(Fixture);

		try {
			expect(document.querySelector('[data-slot="sidebar"][data-mobile="true"]')).toBeNull();

			const trigger = view.container.querySelector<HTMLButtonElement>(
				'[data-slot="sidebar-trigger"]'
			)!;
			trigger.click();

			await vi.waitFor(() => {
				expect(document.querySelector('[data-slot="sidebar"][data-mobile="true"]')).not.toBeNull();
			});

			expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBeNull();
			expect(sidebarCookie()).toBeUndefined();

			const kursusButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
				(button) => button.textContent?.trim() === 'Kursus'
			)!;
			kursusButton.click();

			await vi.waitFor(() => {
				expect(navigationMock.goto).toHaveBeenCalledWith('/courses');
				expect(document.querySelector('[data-slot="sidebar"][data-mobile="true"]')).toBeNull();
			});

			// Re-open and verify non-menu route changes (e.g. history navigation or slow in-flight load) also close it
			trigger.click();
			await vi.waitFor(() => {
				expect(document.querySelector('[data-slot="sidebar"][data-mobile="true"]')).not.toBeNull();
			});

			routeState.to = { url: new URL('http://localhost/admin') };
			await vi.waitFor(() => {
				expect(document.querySelector('[data-slot="sidebar"][data-mobile="true"]')).toBeNull();
			});
		} finally {
			await view.unmount();
		}
	});

	it('keeps the desktop sidebar expanded when the route changes', async () => {
		await browserPage.viewport(1280, 800);
		const view = await render(Fixture, { open: true });

		try {
			await vi.waitFor(() => {
				expect(
					view.container.querySelector('[data-slot="sidebar"]')?.getAttribute('data-state')
				).toBe('expanded');
			});

			const kursusButton = Array.from(
				view.container.querySelectorAll<HTMLButtonElement>('button')
			).find((button) => button.textContent?.trim() === 'Kursus')!;
			kursusButton.click();

			await vi.waitFor(() => {
				expect(navigationMock.goto).toHaveBeenCalledWith('/courses');
			});

			expect(
				view.container.querySelector('[data-slot="sidebar"]')?.getAttribute('data-state')
			).toBe('expanded');
		} finally {
			await view.unmount();
		}
	});
});
