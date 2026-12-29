<script lang="ts">
	import BackLink from '$lib/components/back-link.svelte';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { invalidateAll } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import { CircleCheck as CheckCircle2 } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { Progress } from '$lib/components/ui/progress';
	import { learningPathRepository } from '$dependencies/belajar.dependency';
	import type { PracticeDetail } from '../../domain/entities/belajar-path.entity';
	import { labels } from '../models/belajar-path.model';
	import Pronunciation from '$features/speaking/presentation/components/pronunciation-practice-panel.svelte';
	let { initial, celebrate }: { initial: PracticeDetail; celebrate: boolean } = $props();
	let data = $state(untrack(() => initial));
	let index = $state(
		untrack(() =>
			Math.max(
				0,
				initial.items.findIndex((i) => !i.completed)
			)
		)
	);
	let flipped = $state(false);
	let busy = $state(false);
	let message = $state('');
	const item = $derived(data.items[index]);
	const done = $derived(data.items.filter((i) => i.completed).length);
	const pendingCards = $derived(data.items.filter((i) => !i.in_srs).length);
	onMount(() => {
		void learningPathRepository.action(data.id, 'start').catch(() => {
			// Completion is still saved by the existing exercise endpoints.
		});
	});
	const map = $derived(`/belajar?course=${data.course_id}` as Pathname);
	const href = $derived.by(() => {
		const id = item.source_id;
		switch (data.activity_type) {
			case 'kanji':
				return resolve(`/kanji/${id}`);
			case 'grammar':
				return resolve(`/bunpou/points/${id}`);
			case 'reading':
				return resolve(`/dokkai/${id}`);
			case 'listening':
				return resolve(`/choukai/${id}`);
			default:
				return '';
		}
	});
	async function update(action: 'enroll' | 'study' | 'refresh') {
		if (busy) return;
		busy = true;
		message = '';
		try {
			const selectedID = item.id;
			if (action === 'enroll') {
				const { added } = await learningPathRepository.enroll(data.id);
				message = added ? `${added} kartu ditambahkan ke SRS.` : 'Kartu sudah ada di SRS.';
				data = await learningPathRepository.detail(data.id);
				await invalidateAll();
			} else {
				data =
					action === 'study'
						? await learningPathRepository.study(data.id, item.id)
						: await learningPathRepository.detail(data.id);
			}
			const same = data.items.findIndex((entry) => entry.id === selectedID);
			const next = data.items.findIndex((entry) => !entry.completed);
			index =
				same >= 0 && (action === 'enroll' || !data.items[same].completed)
					? same
					: next >= 0
						? next
						: Math.max(0, same);
			if (action !== 'enroll') flipped = false;
		} catch (e) {
			message = e instanceof Error ? e.message : 'Gagal memuat latihan.';
		} finally {
			busy = false;
		}
	}
</script>

<section class="mx-auto max-w-2xl space-y-6 px-5 py-8">
	<BackLink href={resolve(map)} label="Kembali ke jalur belajar" />
	<header class="space-y-2">
		<p class="text-sm font-semibold text-muted-foreground">
			{labels[data.activity_type]} · {data.level} · {done}/{data.items.length} selesai
		</p>
		<h1 class="text-2xl font-bold">{data.title}</h1>
		<p>{data.description}</p>
		<Progress
			class="h-2"
			aria-label="Progres latihan"
			value={done}
			max={Math.max(1, data.items.length)}
		/>
	</header>
	{#if done === data.items.length}
		<div class="rounded-2xl border bg-muted p-5 text-center" class:celebrate>
			<CheckCircle2 class="mx-auto mb-2 size-9 text-emerald-600" />
			<h2 class="mb-3 text-xl font-bold">すごい！ Latihan selesai.</h2>
			<Button href={resolve(map)}>Lanjutkan belajar</Button>
		</div>
	{/if}
	{#if data.activity_type === 'kotoba'}
		<button
			class="grid min-h-56 w-full place-content-center gap-4 rounded-3xl border-2 bg-card p-5 shadow-md"
			onclick={() => (flipped = !flipped)}
		>
			<strong class="text-4xl" lang="ja">{item.label}</strong>
			{#if flipped}<span class="text-lg">{item.detail}</span>{:else}<span
					class="text-muted-foreground"
				>
					Ketuk untuk melihat arti
				</span>{/if}
		</button>
		<Button disabled={busy || !flipped} onclick={() => update('study')}>Sudah dipelajari</Button>
	{:else if data.activity_type === 'speaking'}
		{@const sentence = data.items[index]}
		{#key sentence.id}
			<Pronunciation
				sourceType={sentence.source_type}
				itemKey={sentence.item_key}
				level={data.level}
				referenceText={sentence.label}
				translationId={sentence.detail}
				onResultRecorded={() => void update('refresh')}
			/>
		{/key}
	{:else}
		<div class="space-y-3 rounded-2xl border bg-card p-6">
			<h2 class="text-xl font-bold">{item.label}</h2>
			<p>{item.detail}</p>
			<Button href={`${href}?latihan=${data.id}&course=${data.course_id}`}>
				{item.completed ? 'Ulangi' : 'Mulai latihan'}
			</Button>
		</div>
	{/if}
	<div class="flex flex-wrap gap-2">
		{#each data.items as entry, i (entry.id)}
			<button
				class="rounded-lg border px-3 py-2 text-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground"
				disabled={busy}
				aria-pressed={index === i}
				onclick={() => {
					index = i;
					flipped = false;
				}}
			>
				{entry.completed ? '✓ ' : ''}{i + 1}
			</button>
		{/each}
	</div>
	{#if ['kotoba', 'kanji', 'grammar'].includes(data.activity_type)}
		<Button variant="outline" disabled={busy || !pendingCards} onclick={() => update('enroll')}>
			{pendingCards ? `Tambahkan ${pendingCards} kartu ke SRS` : 'Semua kartu sudah di SRS'}
		</Button>
	{/if}
	<p role="status">{message}</p>
	<BackLink href={resolve(map)} label="Kembali ke peta" />
</section>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.celebrate {
			animation: pop 0.5s ease-out;
		}
		@keyframes pop {
			0% {
				transform: scale(0.93);
				opacity: 0.2;
			}
			65% {
				transform: scale(1.035);
			}
		}
	}
</style>
