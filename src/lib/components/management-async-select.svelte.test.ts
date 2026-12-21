import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import ManagementAsyncSelect from './management-async-select.svelte';
import type { AsyncSelectOption } from '$lib/models/lazy-option-search';

it('keeps selected items while searching and supports clearing a multi-selection', async () => {
	const first = { value: 'first', label: 'Pola pertama' };
	const second = { value: 'second', label: 'Pola kedua' };
	const search = vi.fn().mockResolvedValue([second]);
	const onValueChange = vi.fn<(value: AsyncSelectOption[]) => void>();
	const { rerender } = render(ManagementAsyncSelect<true>, {
		id: 'related',
		label: 'Pola terkait',
		placeholder: 'Cari pola...',
		multiple: true,
		value: [first],
		onValueChange,
		search
	});

	const input = page.getByRole('combobox', { name: 'Pola terkait' });
	await input.click();
	await expect.element(page.getByText('Ketik untuk mencari.')).toBeVisible();
	expect(search).not.toHaveBeenCalled();
	await input.fill('kedua');
	await page.getByRole('option', { name: second.label }).click();
	expect(search).toHaveBeenCalledExactlyOnceWith('kedua');
	expect(onValueChange).toHaveBeenLastCalledWith([first, second]);

	await rerender({ value: [first, second] });
	await expect.element(page.getByText(first.label, { exact: true })).toBeVisible();
	await expect.element(page.getByText(second.label, { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Kosongkan pilihan Pola terkait' }).click();
	expect(onValueChange).toHaveBeenLastCalledWith([]);
});
