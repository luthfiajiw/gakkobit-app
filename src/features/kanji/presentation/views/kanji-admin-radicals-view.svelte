<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import {
	updateKanjiAdminRadicalUseCase
} from '$dependencies/kanji.dependency';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { KanjiApiError, type KanjiRadical } from '../../domain/entities/kanji.entity';
	import { CircleExclamationPoint as AlertCircle, ArrowLeft, Check, LoaderCircle, Save, Search } from '@lucide/svelte';

	interface Props {
		radicals: KanjiRadical[];
	}

	let { radicals: initialRadicals }: Props = $props();

	let radicals = $state<KanjiRadical[]>(untrack(() => initialRadicals));
	let draftNames = $state<Record<number, string>>(
		Object.fromEntries(untrack(() => initialRadicals).map((rad) => [rad.id, rad.name_id]))
	);
	let search = $state('');
	let savingId = $state<number | null>(null);
	let savedId = $state<number | null>(null);
	let errorMessage = $state<string | null>(null);

	const filteredRadicals = $derived.by(() => {
		const q = search.trim().toLowerCase();
		if (!q) return radicals;
		return radicals.filter(
			(rad) =>
				String(rad.id).includes(q) ||
				rad.character.includes(q) ||
				(draftNames[rad.id] ?? rad.name_id).toLowerCase().includes(q)
		);
	});

	async function handleSaveRadical(radical: KanjiRadical) {
		if (savingId !== null) return;
		savingId = radical.id;
		savedId = null;
		errorMessage = null;

		try {
			const updated = await updateKanjiAdminRadicalUseCase.exec(radical.id, {
				name_id: (draftNames[radical.id] ?? '').trim()
			});
			radicals = radicals.map((item) => (item.id === updated.id ? updated : item));
			draftNames = { ...draftNames, [updated.id]: updated.name_id };
			savedId = updated.id;
		} catch (cause) {
			if (cause instanceof KanjiApiError && cause.status === 401) {
				await goto(resolve('/signin'));
				return;
			}
			errorMessage =
				cause instanceof Error ? cause.message : `Gagal menyimpan nama radikal #${radical.id}.`;
		} finally {
			savingId = null;
		}
	}
</script>

<div class="flex flex-col space-y-6">
	<div class="flex items-center gap-2">
		<Button href={resolve('/(protected)/admin/kanji')} variant="outline" size="sm" class="gap-1.5">
			<ArrowLeft class="size-4" />
			Kembali ke Daftar Kanji
		</Button>
	</div>

	<ManagementPageHeader
		title="Radikal Kangxi (214)"
		description="Lengkapi nama bahasa Indonesia untuk 214 radikal Kangxi agar tampil informatif di halaman siswa."
	/>

	{#if errorMessage}
		<div
			class="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
			role="alert"
		>
			<AlertCircle class="size-5 shrink-0" aria-hidden="true" />
			<span>{errorMessage}</span>
		</div>
	{/if}

	<div class="relative max-w-md">
		<Search
			class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			type="search"
			bind:value={search}
			aria-label="Cari radikal berdasarkan nomor, karakter, atau nama"
			placeholder="Cari nomor, karakter, atau nama radikal..."
			class="h-10 bg-card pl-9"
		/>
	</div>

	<Card.Root>
		<Card.Content class="divide-y divide-border/60 p-0">
			{#each filteredRadicals as radical (radical.id)}
				{@const dirty = (draftNames[radical.id] ?? '').trim() !== radical.name_id}
				<div class="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
					<div class="flex items-center gap-3">
						<span class="w-10 font-mono text-xs text-muted-foreground tabular-nums">
							#{radical.id}
						</span>
						<span
							class="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-amber-50/70 text-xl font-bold dark:bg-amber-950/30"
							lang="ja"
						>
							{radical.character}
						</span>
						<Badge variant="outline" class="text-[11px] tabular-nums">
							{radical.stroke_count} goresan
						</Badge>
					</div>

					<div class="flex flex-1 items-center gap-2 sm:max-w-md">
						<Input
							aria-label={`Nama Indonesia radikal #${radical.id} ${radical.character}`}
							placeholder="Nama bahasa Indonesia (mis. air, orang)"
							value={draftNames[radical.id] ?? ''}
							oninput={(event) => {
								draftNames = {
									...draftNames,
									[radical.id]: (event.currentTarget as HTMLInputElement).value
								};
							}}
						/>
						<Button
							type="button"
							size="sm"
							variant={dirty ? 'default' : 'outline'}
							disabled={savingId === radical.id || !dirty}
							onclick={() => void handleSaveRadical(radical)}
							class="min-w-24 gap-1.5"
						>
							{#if savingId === radical.id}
								<LoaderCircle class="size-3.5 animate-spin" />
								Simpan
							{:else if savedId === radical.id && !dirty}
								<Check class="size-3.5 text-emerald-600" />
								Tersimpan
							{:else}
								<Save class="size-3.5" />
								Simpan
							{/if}
						</Button>
					</div>
				</div>
			{:else}
				<p class="py-10 text-center text-sm text-muted-foreground">
					Radikal tidak ditemukan untuk kata kunci tersebut.
				</p>
			{/each}
		</Card.Content>
	</Card.Root>
</div>
