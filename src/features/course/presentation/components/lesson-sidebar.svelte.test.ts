import { afterEach, describe, expect, it, vi } from 'vitest';
import { page as browserPage } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import Fixture from './lesson-sidebar.test-fixture.svelte';
import '../../../../routes/layout.css';

const sampleModules = [
	{
		id: 'mod-1',
		title: 'Modul 1: Kana',
		order: '1',
		completedCount: '2/10',
		lessons: Array.from({ length: 10 }, (_, index) => ({
			id: `lesson-1-${index + 1}`,
			title: `Pelajaran 1.${index + 1}`,
			order: `1.${index + 1}`,
			status: (index < 2 ? 'completed' : 'unlocked') as 'completed' | 'unlocked'
		}))
	},
	{
		id: 'mod-2',
		title: 'Modul 2: Tata Bahasa',
		order: '2',
		completedCount: '0/12',
		lessons: Array.from({ length: 12 }, (_, index) => ({
			id: `lesson-2-${index + 1}`,
			title: `Pelajaran 2.${index + 1}`,
			order: `2.${index + 1}`,
			status: 'unlocked' as const
		}))
	}
];

function expectButtonVisibleInViewport(viewport: HTMLElement, button: HTMLButtonElement): void {
	const viewportRect = viewport.getBoundingClientRect();
	const buttonRect = button.getBoundingClientRect();
	expect(buttonRect.top).toBeGreaterThanOrEqual(viewportRect.top - 1);
	expect(buttonRect.bottom).toBeLessThanOrEqual(viewportRect.bottom + 1);
}

afterEach(async () => {
	await browserPage.viewport(1280, 800);
});

describe('LessonSidebar auto-scroll and auto-focus', () => {
	it('auto-scrolls and auto-focuses the active lesson on desktop mount', async () => {
		await browserPage.viewport(1280, 800);
		const view = await render(Fixture, {
			modules: sampleModules,
			activeLessonId: 'lesson-2-10',
			isOpen: true
		});

		try {
			await vi.waitFor(() => {
				const viewport = view.container.querySelector<HTMLElement>(
					'[data-slot="scroll-area-viewport"]'
				)!;
				const activeButton = view.container.querySelector<HTMLButtonElement>(
					'[data-lesson-id="lesson-2-10"]'
				)!;

				expect(viewport).not.toBeNull();
				expect(activeButton).not.toBeNull();
				expect(viewport.scrollTop).toBeGreaterThan(0);
				expect(document.activeElement).toBe(activeButton);
				expect(activeButton.getAttribute('aria-current')).toBe('page');
				expectButtonVisibleInViewport(viewport, activeButton);
			});
		} finally {
			await view.unmount();
		}
	});

	it('expands a collapsed module, scrolls, and focuses when activeLessonId changes', async () => {
		await browserPage.viewport(1280, 800);
		const view = await render(Fixture, {
			modules: sampleModules,
			activeLessonId: 'lesson-1-1',
			isOpen: true
		});

		try {
			await vi.waitFor(() => {
				expect(document.activeElement).toBe(
					view.container.querySelector('[data-lesson-id="lesson-1-1"]')
				);
			});

			// Collapse Module 2 manually
			const module2Toggle = Array.from(
				view.container.querySelectorAll<HTMLButtonElement>('aside button')
			).find((button) => button.textContent?.includes('Modul 2: Tata Bahasa'))!;
			module2Toggle.click();
			await tick();
			expect(view.container.querySelector('[data-lesson-id="lesson-2-11"]')).toBeNull();

			// Switch active lesson to one inside the collapsed Module 2
			await view.rerender({
				modules: sampleModules,
				activeLessonId: 'lesson-2-11',
				isOpen: true
			});

			await vi.waitFor(() => {
				const viewport = view.container.querySelector<HTMLElement>(
					'[data-slot="scroll-area-viewport"]'
				)!;
				const nextButton = view.container.querySelector<HTMLButtonElement>(
					'[data-lesson-id="lesson-2-11"]'
				)!;
				expect(nextButton).not.toBeNull();
				expect(document.activeElement).toBe(nextButton);
				expectButtonVisibleInViewport(viewport, nextButton);
			});
		} finally {
			await view.unmount();
		}
	});

	it('does not reopen a module collapsed by the user while activeLessonId stays unchanged', async () => {
		await browserPage.viewport(1280, 800);
		const view = await render(Fixture, {
			modules: sampleModules,
			activeLessonId: 'lesson-1-2',
			isOpen: true
		});

		try {
			await vi.waitFor(() => {
				expect(document.activeElement).toBe(
					view.container.querySelector('[data-lesson-id="lesson-1-2"]')
				);
			});

			const module1Toggle = Array.from(
				view.container.querySelectorAll<HTMLButtonElement>('aside button')
			).find((button) => button.textContent?.includes('Modul 1: Kana'))!;
			module1Toggle.click();
			await tick();

			expect(view.container.querySelector('[data-lesson-id="lesson-1-2"]')).toBeNull();
		} finally {
			await view.unmount();
		}
	});

	it('re-scrolls and re-focuses when the desktop sidebar is reopened', async () => {
		await browserPage.viewport(1280, 800);
		const view = await render(Fixture, {
			modules: sampleModules,
			activeLessonId: 'lesson-2-9',
			isOpen: false
		});

		try {
			expect(view.container.querySelector('aside')).toBeNull();

			await view.rerender({
				modules: sampleModules,
				activeLessonId: 'lesson-2-9',
				isOpen: true
			});

			await vi.waitFor(() => {
				const viewport = view.container.querySelector<HTMLElement>(
					'[data-slot="scroll-area-viewport"]'
				)!;
				const activeButton = view.container.querySelector<HTMLButtonElement>(
					'[data-lesson-id="lesson-2-9"]'
				)!;
				expect(document.activeElement).toBe(activeButton);
				expectButtonVisibleInViewport(viewport, activeButton);
			});
		} finally {
			await view.unmount();
		}
	});

	it('auto-scrolls and auto-focuses the active lesson when the mobile sheet opens', async () => {
		await browserPage.viewport(390, 600);
		const view = await render(Fixture, {
			modules: sampleModules,
			activeLessonId: 'lesson-2-11',
			isOpen: true,
			isMobileOpen: false
		});

		try {
			// Hidden desktop sidebar should not steal focus on mobile
			expect(document.activeElement).toBe(document.body);

			const trigger = view.container.querySelector<HTMLButtonElement>(
				'button[aria-label="Buka daftar materi"]'
			)!;
			trigger.click();

			await vi.waitFor(() => {
				const sheet = document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!;
				expect(sheet).not.toBeNull();
				const viewport = sheet.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
				const activeButton = sheet.querySelector<HTMLButtonElement>(
					'[data-lesson-id="lesson-2-11"]'
				)!;

				expect(activeButton).not.toBeNull();
				expect(viewport.scrollTop).toBeGreaterThan(0);
				expect(document.activeElement).toBe(activeButton);
				expectButtonVisibleInViewport(viewport, activeButton);
			});
		} finally {
			await view.unmount();
		}
	});
});
