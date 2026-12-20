<script lang="ts" generics="Request, Result, Item">
	import { onDestroy, type Snippet } from 'svelte';
	import { Sparkles } from 'lucide-svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import type { Generation } from '$lib/http/ai-generation';

	let {
		title,
		disabled = false,
		fields,
		makeRequest,
		generate,
		items,
		preview,
		itemPreview,
		regenerate,
		apply,
		canApply = (selected) => selected.length > 0
	}: {
		title: string;
		disabled?: boolean;
		fields: Snippet;
		makeRequest: () => Request;
		generate: (request: Request, signal: AbortSignal) => Promise<Generation<Result>>;
		items: (result: Result) => Item[];
		preview?: Snippet<[Result]>;
		itemPreview: Snippet<[Item]>;
		regenerate?: (
			request: Request,
			result: Result,
			item: Item,
			all: Item[],
			signal: AbortSignal
		) => Promise<Item>;
		apply: (result: Result, selected: Item[], request: Request) => boolean | void;
		canApply?: (selected: Item[], result: Result) => boolean;
	} = $props();

	const formId = $props.id();
	let open = $state(false);
	let result = $state.raw<Generation<Result>>();
	let candidates = $state.raw<Item[]>([]);
	let selected = $state<boolean[]>([]);
	let sourceRequest: Request | undefined;
	let busy = $state(false);
	let error = $state('');
	let controller: AbortController | undefined;
	const chosen = $derived(candidates.filter((_, index) => selected[index]));

	function changeOpen(value: boolean) {
		open = value;
		if (!value) {
			controller?.abort();
			controller = undefined;
			busy = false;
			error = '';
			result = undefined;
			candidates = [];
			selected = [];
			sourceRequest = undefined;
		}
	}

	onDestroy(() => controller?.abort());

	async function run(index?: number) {
		if (busy) return;
		const request = new AbortController();
		controller = request;
		busy = true;
		error = '';
		try {
			if (index === undefined) {
				const input = makeRequest();
				const next = await generate(input, request.signal);
				if (request.signal.aborted) return;
				result = next;
				sourceRequest = input;
				candidates = items(next.data);
				selected = candidates.map(() => true);
			} else if (regenerate && result && sourceRequest !== undefined) {
				const next = await regenerate(
					sourceRequest,
					result.data,
					candidates[index],
					candidates,
					request.signal
				);
				if (request.signal.aborted) return;
				candidates = candidates.map((item, i) => (i === index ? next : item));
			}
		} catch (cause) {
			if (!request.signal.aborted)
				error = cause instanceof Error ? cause.message : 'Generasi AI gagal.';
		} finally {
			if (controller === request) {
				controller = undefined;
				busy = false;
			}
		}
	}

	function useResults() {
		if (!result || sourceRequest === undefined || busy) return;
		try {
			if (apply(result.data, chosen, sourceRequest) !== false) changeOpen(false);
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Hasil tidak dapat dimasukkan.';
		}
	}
</script>

{#snippet header()}
	<Dialog.Header class="pr-8">
		<Dialog.Title>{title}</Dialog.Title>
		<Dialog.Description>
			Periksa bahasa Jepang, level, dan jawaban sebelum menggunakan hasil. Materi sumber diproses
			oleh penyedia AI; jangan masukkan data pribadi siswa.
		</Dialog.Description>
	</Dialog.Header>
{/snippet}

<Dialog.Root {open} onOpenChange={changeOpen}>
	<Dialog.Trigger {disabled}>
		{#snippet child({ props })}
			<Button {...props} variant="secondary">
				<Sparkles data-icon="inline-start" class="size-4" aria-hidden="true" />
				Buat dengan AI
			</Button>
		{/snippet}
	</Dialog.Trigger>
	<Dialog.Content class="max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-2xl">
		{@render header()}
		<div class="-mx-4 min-h-0 min-w-0 space-y-3 overflow-y-auto px-4 py-1">
			<form
				id={formId}
				onsubmit={(event) => {
					event.preventDefault();
					void run();
				}}
			>
				<fieldset class="grid gap-3" disabled={busy}>
					{@render fields()}
				</fieldset>
			</form>
			{#if busy}<p role="status">AI sedang menyiapkan materi…</p>{/if}
			{#if error}<p role="alert" class="text-destructive">{error}</p>{/if}
			{#if result}
				{#if result.meta.valid_count < result.meta.requested_count || result.meta.valid_count < result.meta.generated_count}
					<p role="status">
						AI menghasilkan {result.meta.generated_count}; {result.meta.valid_count} lolos pemeriksaan
						struktur dari {result.meta.requested_count} yang diminta.
					</p>
				{/if}
				{@render preview?.(result.data)}
				{#if candidates.length}
					<label class="flex items-center gap-2">
						<input
							type="checkbox"
							checked={chosen.length === candidates.length}
							onchange={(event) => (selected = candidates.map(() => event.currentTarget.checked))}
						/>
						Pilih semua ({chosen.length}/{candidates.length})
					</label>
					<ol class="grid gap-3">
						{#each candidates as item, index (index)}
							<li class="grid gap-2 rounded-lg border p-3">
								<label class="flex items-center gap-2 font-medium">
									<input type="checkbox" bind:checked={selected[index]} />
									Gunakan item {index + 1}
								</label>
								{@render itemPreview(item)}
								{#if regenerate}
									<Button
										type="button"
										size="sm"
										variant="outline"
										class="justify-self-start"
										disabled={busy}
										onclick={() => void run(index)}
									>
										Buat ulang item {index + 1}
									</Button>
								{/if}
							</li>
						{/each}
					</ol>
				{/if}
			{/if}
		</div>
		<Dialog.Footer class="flex-row flex-wrap justify-end">
			<Dialog.Close>
				{#snippet child({ props })}
					<Button {...props} variant="outline">Batal</Button>
				{/snippet}
			</Dialog.Close>
			<Button type="submit" form={formId} variant={result ? 'outline' : 'default'} disabled={busy}>
				{result ? 'Buat Ulang Semua' : 'Buat draf'}
			</Button>
			{#if result}
				<Button
					type="button"
					disabled={busy || !canApply(chosen, result.data)}
					onclick={useResults}
				>
					Masukkan ke editor
				</Button>
			{/if}
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
