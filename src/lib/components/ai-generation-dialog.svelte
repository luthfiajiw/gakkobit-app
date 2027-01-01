<script lang="ts" generics="Request, Result, Item">
	import { onDestroy, onMount, type Snippet } from 'svelte';
	import { Sparkles } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import type { Generation } from '$lib/http/ai-generation';
	import {
		getAIJob,
		reviewAIContent,
		type AIReview,
		type GenerationFeature
	} from '$lib/http/ai-workspace';
	import AIReviewFindings from './ai-review-findings.svelte';

	let {
		title,
		triggerLabel = 'Buat dengan AI',
		description = 'Periksa bahasa Jepang, level, dan jawaban sebelum menggunakan hasil. Materi sumber diproses oleh penyedia AI; jangan masukkan data pribadi siswa.',
		feature,
		aiJobId,
		disabled = false,
		single = false,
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
		triggerLabel?: string;
		description?: string;
		feature?: GenerationFeature;
		aiJobId?: string | null;
		disabled?: boolean;
		single?: boolean;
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
	let resumed = $state(false);
	let review = $state<AIReview>();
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
			resumed = false;
			review = undefined;
		}
	}

	onDestroy(() => controller?.abort());
	onMount(() => {
		const query = new URL(window.location.href).searchParams;
		const id = aiJobId === undefined ? query.get('ai_job') : aiJobId;
		if (feature && id) {
			open = true;
			void loadJob(id, feature);
		} else if (feature && query.get('ai') === '1' && !disabled) {
			open = true;
		}
	});

	function setResult(next: Generation<Result>, input: Request) {
		result = next;
		sourceRequest = input;
		candidates = items(next.data);
		selected = candidates.map((_, index) => !single || index === 0);
	}

	async function loadJob(id: string, target: GenerationFeature) {
		const request = new AbortController();
		controller = request;
		busy = true;
		try {
			const job = await getAIJob<Request, Result>(id, request.signal);
			if (request.signal.aborted) return;
			if (job.feature !== target || job.status !== 'completed' || !job.result || !job.request) {
				throw new Error('Pekerjaan belum selesai atau tidak sesuai dengan editor ini.');
			}
			setResult(job.result, job.request);
			resumed = true;
		} catch (cause) {
			if (!request.signal.aborted)
				error = cause instanceof Error ? cause.message : 'Draf tidak dapat dimuat.';
		} finally {
			if (controller === request) {
				controller = undefined;
				busy = false;
			}
		}
	}

	async function run(index?: number) {
		if (busy) return;
		const request = new AbortController();
		controller = request;
		busy = true;
		error = '';
		review = undefined;
		try {
			if (index === undefined) {
				const input = resumed && sourceRequest !== undefined ? sourceRequest : makeRequest();
				const next = await generate(input, request.signal);
				if (request.signal.aborted) return;
				setResult(next, input);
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

	async function reviewSelected() {
		if (
			!feature ||
			!result ||
			busy ||
			!sourceRequest ||
			typeof sourceRequest !== 'object' ||
			!('level' in sourceRequest) ||
			typeof sourceRequest.level !== 'string'
		)
			return;
		const request = new AbortController();
		controller = request;
		busy = true;
		error = '';
		review = undefined;
		try {
			// Include shared stimulus and metadata, but exclude unselected candidates.
			const original = items(result.data);
			const filtered = Object.fromEntries(
				Object.entries(result.data as object).map(([key, value]) => [
					key,
					value === original ? chosen : value
				])
			);
			const content = JSON.stringify(filtered, null, 2);
			if (content.length > 20000)
				throw new Error('Tinjau lebih sedikit item sekaligus (maksimal 20.000 karakter).');
			const next = await reviewAIContent(sourceRequest.level, feature, content, request.signal);
			if (!request.signal.aborted) review = next.data;
		} catch (cause) {
			if (!request.signal.aborted)
				error = cause instanceof Error ? cause.message : 'Tinjauan AI gagal.';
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
			{description}
		</Dialog.Description>
	</Dialog.Header>
{/snippet}

<Dialog.Root {open} onOpenChange={changeOpen}>
	<Dialog.Trigger {disabled}>
		{#snippet child({ props })}
			<Button {...props} variant="secondary">
				<Sparkles data-icon="inline-start" class="size-4" aria-hidden="true" />
				{triggerLabel}
			</Button>
		{/snippet}
	</Dialog.Trigger>
	<Dialog.Content
		class="max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-2xl"
	>
		{@render header()}
		<div class="-mx-4 min-h-0 min-w-0 space-y-3 overflow-y-auto px-4 py-1">
			<form
				id={formId}
				onsubmit={(event) => {
					event.preventDefault();
					void run();
				}}
			>
				{#if resumed}
					<p>Draf dari antrean. Buat ulang memakai pengaturan yang sama.</p>
				{:else}
					<fieldset class="grid gap-3" disabled={busy}>
						{@render fields()}
					</fieldset>
				{/if}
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
					{#if !single}
						<label class="flex items-center gap-2">
							<input
								type="checkbox"
								checked={chosen.length === candidates.length}
								onchange={(event) => (selected = candidates.map(() => event.currentTarget.checked))}
							/>
							Pilih semua ({chosen.length}/{candidates.length})
						</label>
					{/if}
					<ol class="grid gap-3">
						{#each candidates as item, index (index)}
							<li class="grid gap-2 rounded-lg border p-3">
								<label class="flex items-center gap-2 font-medium">
									{#if single}
										<input
											type="radio"
											name={formId}
											checked={selected[index]}
											onchange={() => (selected = candidates.map((_, i) => i === index))}
										/>
									{:else}
										<input type="checkbox" bind:checked={selected[index]} />
									{/if}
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
			{#if review}<AIReviewFindings {review} />{/if}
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
				{#if feature}
					<Button
						type="button"
						variant="outline"
						disabled={busy || !canApply(chosen, result.data)}
						onclick={reviewSelected}
					>
						Tinjau dengan AI
					</Button>
				{/if}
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
