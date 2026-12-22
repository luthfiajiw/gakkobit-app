<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { activityRepository } from '$dependencies/activity.dependency';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Select from '$lib/components/ui/select';
	import {
		activityHistoryLabels,
		type ActivityHistoryItem,
		type ActivityHistoryPage
	} from '../../domain/entities/activity-history.entity';
	import ActivityHistoryReviews from './activity-history-reviews.svelte';

	let { initial, query }: { initial: ActivityHistoryPage | null; query: string } = $props();
	const kindId = $props.id();
	const allKindsLabel = 'Semua aktivitas';
	const kinds = [
		{ value: '', label: allKindsLabel },
		...Object.entries(activityHistoryLabels).map(([value, label]) => ({ value, label }))
	];
	let filters = $derived(new URLSearchParams(query));
	let extraItems = $state<ActivityHistoryItem[]>([]);
	let nextCursor = $state<string | undefined>();
	let loadedMore = $state(false);
	let loading = $state(false);
	let loadError = $state(false);
	const items = $derived([...(initial?.items ?? []), ...extraItems]);
	const cursor = $derived(loadedMore ? nextCursor : initial?.pagination.next_cursor);
	const timezone = $derived(initial?.timezone ?? 'Asia/Jakarta');
	const time = $derived(
		new Intl.DateTimeFormat('id-ID', {
			timeZone: timezone,
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23'
		})
	);
	const day = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' });

	function applyFilters(event: SubmitEvent) {
		event.preventDefault();
		if (!(event.currentTarget instanceof HTMLFormElement)) return;
		const url = new URL(page.url);
		url.search = 'tab=history';
		for (const [name, value] of new FormData(event.currentTarget)) {
			if (typeof value === 'string' && value.trim()) url.searchParams.set(name, value.trim());
		}
		void goto(url, { noScroll: true, keepFocus: true });
	}

	async function loadMore() {
		if (!cursor || loading) return;
		loading = true;
		loadError = false;
		try {
			const params = new URLSearchParams(query);
			params.set('cursor', cursor);
			const result = await activityRepository.getHistory(params);
			extraItems = [...extraItems, ...result.items];
			nextCursor = result.pagination.next_cursor;
			loadedMore = true;
		} catch {
			loadError = true;
		} finally {
			loading = false;
		}
	}

	function actionHref(action: ActivityHistoryItem['action']) {
		if (!action) return undefined;
		const id = encodeURIComponent(action.target_id);
		switch (action.target) {
			case 'course':
				return resolve(`/courses/${id}`);
			case 'lesson':
				if (!action.parent_id) return undefined;
				return `${resolve(`/courses/${encodeURIComponent(action.parent_id)}/lessons`)}?lesson=${id}`;
			case 'kotoba_topic':
				return resolve(`/kotoba/${id}`);
			case 'listening_set':
				return resolve(`/choukai/${id}`);
			case 'reading':
				return resolve(`/dokkai/${id}`);
			case 'kanji':
				return resolve(`/kanji/${id}`);
			case 'grammar_point':
				return resolve(`/bunpou/points/${id}`);
			case 'jlpt_mock':
				return resolve(`/jlpt/attempts/${id}`);
			case 'placement':
				return resolve(`/jlpt/placement/results/${id}`);
		}
	}

	function resultLabel(item: ActivityHistoryItem) {
		const m = item.metadata;
		return [
			m.mode === 'practice' ? 'Latihan' : m.mode === 'simulation' ? 'Simulasi' : null,
			m.exercise_type === 'sentence_order'
				? 'Susun Kalimat'
				: m.exercise_type === 'grammar_star'
					? 'Soal ★ JLPT'
					: null,
			m.attempt_count != null ? `Selesai dalam ${m.attempt_count} percobaan` : null,
			m.correct_count != null && m.total_items != null
				? `${m.correct_count}/${m.total_items} benar`
				: null,
			m.graduated_count != null ? `${m.graduated_count} dikuasai` : null,
			m.score_percent != null ? `${m.score_percent}%` : null,
			m.is_passed != null ? (m.is_passed ? 'Lulus' : 'Belum lulus') : null,
			m.overall_score != null ? `${m.overall_score}/100` : null,
			m.estimated_score != null ? `${m.estimated_score}/180` : null,
			m.estimated_passed != null
				? m.estimated_passed
					? 'Estimasi lulus'
					: 'Estimasi belum lulus'
				: null,
			m.unique_cards != null
				? `${m.unique_cards} kartu${m.unknown_card_reviews ? ' teridentifikasi' : ''} · ${m.review_count} ulasan`
				: null
		]
			.filter(Boolean)
			.join(' · ');
	}
</script>

<section class="space-y-5 rounded-xl border bg-card p-4 sm:p-6" aria-labelledby="learning-history">
	<header>
		<h2 id="learning-history" class="text-xl font-semibold">Riwayat Belajar</h2>
		<p class="text-sm text-muted-foreground">
			Telusuri materi dan latihan yang telah Anda selesaikan.
		</p>
	</header>

	{#key query}
		<form method="GET" onsubmit={applyFilters} class="grid items-end gap-3 sm:grid-cols-2">
			<input type="hidden" name="tab" value="history" />
			<label class="grid gap-1 text-sm font-medium">
				Cari materi atau kartu
				<Input
					name="search"
					maxlength={150}
					value={filters.get('search') ?? ''}
					placeholder="Misalnya: 食べる"
				/>
			</label>
			<div class="grid gap-1 text-sm font-medium">
				<label for={kindId}>Jenis aktivitas</label>
				<Select.Root type="single" name="kind" items={kinds} value={filters.get('kind') ?? ''}>
					<Select.Trigger id={kindId} class="h-9 w-full min-w-0">
						<Select.Value placeholder={allKindsLabel} />
					</Select.Trigger>
					<Select.Content>
						{#each kinds as kind (kind.value)}
							<Select.Item value={kind.value} label={kind.label}>{kind.label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
			<label class="grid gap-1 text-sm font-medium">
				Tanggal awal
				<Input type="date" name="date_from" value={filters.get('date_from') ?? ''} />
			</label>
			<label class="grid gap-1 text-sm font-medium">
				Tanggal akhir
				<Input type="date" name="date_to" value={filters.get('date_to') ?? ''} />
			</label>
			<div class="flex flex-wrap gap-2 sm:col-span-2">
				<Button type="submit">Terapkan filter</Button>
				{#if query}
					<Button variant="outline" href={`${resolve('/profile')}?tab=history`}>
						Reset filter
					</Button>
				{/if}
			</div>
		</form>
	{/key}

	{#if !initial}
		<p class="text-sm text-destructive" role="alert">
			Riwayat belajar gagal dimuat. Periksa filter atau coba lagi.
		</p>
		<Button variant="outline" onclick={() => invalidateAll()}>Coba lagi</Button>
	{:else}
		{#if initial.history_may_be_incomplete}
			<p class="text-xs text-muted-foreground">
				Sebagian aktivitas sebelum fitur ini tersedia mungkin belum tercatat lengkap.
			</p>
		{/if}
		{#if items.length === 0}
			<p class="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
				{query
					? 'Aktivitas tidak ditemukan. Coba ubah kata kunci atau filter.'
					: 'Belum ada riwayat belajar. Hasil belajar yang selesai akan muncul di sini.'}
			</p>
			{#if !query}<Button href={resolve('/belajar')}>Mulai belajar</Button>{/if}
		{:else}
			<ol class="space-y-2">
				{#each items as item, index (item.id)}
					{@const href = actionHref(item.action)}
					<li>
						{#if items[index - 1]?.local_date !== item.local_date}
							<h3 class="mt-4 mb-2 text-sm font-semibold">
								{day.format(new Date(`${item.local_date}T00:00:00Z`))}
							</h3>
						{/if}
						<div class="space-y-1 rounded-lg border p-3">
							<div class="flex items-start justify-between gap-3">
								<p class="min-w-0 font-semibold break-words">{item.title}</p>
								<time
									datetime={item.occurred_at}
									class="shrink-0 text-sm text-muted-foreground tabular-nums"
								>
									{time.format(new Date(item.occurred_at))}
								</time>
							</div>
							<p class="text-sm text-muted-foreground">
								{[
									activityHistoryLabels[item.kind],
									item.level,
									item.metadata.course_title,
									item.metadata.module_title
								]
									.filter(Boolean)
									.join(' · ')}
							</p>
							<p class="text-sm">{resultLabel(item) || 'Selesai'}</p>
							{#if item.action?.type === 'expand_reviews'}
								<ActivityHistoryReviews
									action={item.action}
									search={filters.get('search') ?? ''}
									{time}
								/>
							{:else if href}
								<a class="inline-block text-sm font-medium text-primary-ink underline" {href}>
									{item.action?.type === 'view_result' ? 'Lihat hasil' : 'Buka materi'}
								</a>
							{/if}
						</div>
					</li>
				{/each}
			</ol>
			{#if loadError}<p class="text-sm text-destructive" role="alert">
					Aktivitas berikutnya gagal dimuat.
				</p>{/if}
			{#if cursor}
				<Button variant="outline" onclick={loadMore} disabled={loading}>
					{loading ? 'Memuat…' : loadError ? 'Coba lagi' : 'Muat lebih banyak'}
				</Button>
			{/if}
		{/if}
	{/if}
</section>
