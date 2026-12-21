<script module lang="ts">
	export type { AsyncSelectOption } from '$lib/models/lazy-option-search';
</script>

<script lang="ts" generics="Multiple extends boolean = false">
	import Select from 'svelte-select';
	import { X } from 'lucide-svelte';
	import type { AsyncSelectOption } from '$lib/models/lazy-option-search';

	type Value = Multiple extends true ? AsyncSelectOption[] : AsyncSelectOption | null;

	let {
		id,
		label,
		search,
		placeholder,
		description,
		hideLabel = false,
		multiple,
		value,
		onValueChange
	}: {
		id: string;
		label: string;
		search: (query: string) => Promise<AsyncSelectOption[]>;
		placeholder: string;
		description?: string;
		hideLabel?: boolean;
		multiple?: Multiple;
		value: Value;
		onValueChange: (value: Value) => void;
	} = $props();
	const selected = $derived(Array.isArray(value) ? value : value ? [value] : []);

	function changeValue(next: AsyncSelectOption | AsyncSelectOption[] | undefined) {
		const normalized = multiple ? (Array.isArray(next) ? next : []) : (next ?? null);
		onValueChange(normalized as Value);
	}

	let filterText = $state('');
	let listOpen = $state(false);
	let result = $state<{ query: string; items: AsyncSelectOption[]; failed: boolean } | null>(null);
	const query = $derived(filterText.trim());
	const currentResult = $derived(result?.query === query ? result : null);
	const loading = $derived(Boolean(query && !currentResult));

	$effect(() => {
		const searchQuery = query;
		const searchOptions = search;
		result = null;
		if (!searchQuery) return;

		let active = true;
		const timer = setTimeout(async () => {
			try {
				const items = await searchOptions(searchQuery);
				if (active) result = { query: searchQuery, items, failed: false };
			} catch {
				if (active) result = { query: searchQuery, items: [], failed: true };
			}
		}, 300);

		return () => {
			active = false;
			clearTimeout(timer);
		};
	});
</script>

<div class="field min-w-0 space-y-2">
	<label for={id} class={hideLabel ? 'sr-only' : 'block text-sm font-medium'}>{label}</label>
	<Select
		{id}
		{placeholder}
		{loading}
		bind:filterText
		bind:listOpen
		{multiple}
		bind:value={() => value ?? undefined, changeValue}
		items={currentResult?.items ?? []}
		itemFilter={() => true}
		showChevron
		inputAttributes={{
			role: 'combobox',
			'aria-expanded': listOpen,
			'aria-describedby': description ? `${id}-description` : undefined
		}}
	>
		{#snippet clearIcon()}
			<X class="size-4" aria-hidden="true" />
			<span class="sr-only">Kosongkan pilihan {label}</span>
		{/snippet}
		{#snippet item({ item })}
			<div
				role="option"
				aria-selected={selected.some((option) => option.value === item.value)}
				class="truncate"
			>
				{item.label}
			</div>
		{/snippet}
		{#snippet empty()}
			<p class="px-3 py-2 text-sm text-muted-foreground" role="status">
				{#if !query}
					Ketik untuk mencari.
				{:else if loading}
					Mencari...
				{:else if currentResult?.failed}
					Pencarian gagal. Coba ketik ulang.
				{:else}
					Tidak ada hasil.
				{/if}
			</p>
		{/snippet}
	</Select>
	{#if description}
		<p id={`${id}-description`} class="text-sm text-kelp-500">{description}</p>
	{/if}
</div>

<style>
	.field :global(.svelte-select) {
		--height: 2.5rem;
		--background: var(--card);
		--border: 1px solid var(--input);
		--border-hover: 1px solid var(--input);
		--border-focused: 1px solid var(--ring);
		--border-radius: var(--radius-md);
		--padding: 0 0 0 0.75rem;
		--font-size: 0.875rem;
		--input-color: var(--foreground);
		--placeholder-color: var(--muted-foreground);
		--icons-color: var(--muted-foreground);
		--chevron-height: auto;
		--list-background: var(--popover);
		--list-border-radius: var(--radius-md);
		--item-color: var(--popover-foreground);
		--item-hover-bg: var(--accent);
		--item-is-active-bg: var(--accent);
		--item-is-active-color: var(--accent-foreground);
	}
</style>
