<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { page } from '$app/state';
	import {
	searchGrammarAdminTopics,
	deleteGrammarAdminPointUseCase,
	deleteGrammarAdminTopicUseCase
} from '$dependencies/grammar.dependency';
	import { DataTable } from '$lib/components/data-table';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import ManagementSelect from '$lib/components/management-select.svelte';
	import ManagementAsyncSelect from '$lib/components/management-async-select.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import {
		GRAMMAR_LEVELS,
		GrammarApiError,
		type AdminGrammarPointSummary,
		type AdminGrammarTopic
	} from '../../domain/entities/grammar.entity';
	import { createGrammarAdminPointsColumns } from '../components/grammar-admin-points-columns';
	import { createGrammarAdminTopicsColumns } from '../components/grammar-admin-topics-columns';
	import { BookText, ListTree, Plus } from '@lucide/svelte';

	interface Props {
		tab: 'topics' | 'points';
		topics: AdminGrammarTopic[];
		topicsMeta?: PaginationMeta;
		selectedTopic: AdminGrammarTopic | null;
		points: AdminGrammarPointSummary[];
		pointsMeta?: PaginationMeta;
	}

	let { tab, topics, topicsMeta, selectedTopic, points, pointsMeta }: Props = $props();

	let busy = $state(false);
	let errorMessage = $state('');
	let noticeMessage = $state('');
	let deletingTopic = $state<AdminGrammarTopic | null>(null);
	let deletingPoint = $state<AdminGrammarPointSummary | null>(null);
	let deleteOpen = $state(false);

	const currentLevel = $derived(page.url.searchParams.get('level') ?? 'all');
	const currentStatus = $derived(page.url.searchParams.get('status') ?? 'all');
	const currentTopicId = $derived(page.url.searchParams.get('topic_id') ?? 'all');
	const topicFilterValue = $derived(
		currentTopicId === 'all'
			? null
			: {
					value: currentTopicId,
					label: selectedTopic ? `[${selectedTopic.level}] ${selectedTopic.title}` : currentTopicId
				}
	);

	const topicColumns = createGrammarAdminTopicsColumns((topic) => {
		deletingPoint = null;
		deletingTopic = topic;
		deleteOpen = true;
	});

	const pointColumns = createGrammarAdminPointsColumns((point) => {
		deletingTopic = null;
		deletingPoint = point;
		deleteOpen = true;
	});

	function switchTab(nextTab: 'topics' | 'points') {
		const url = new URL(page.url);
		if (nextTab === 'topics') {
			url.searchParams.delete('tab');
			url.searchParams.delete('topic_id');
		} else {
			url.searchParams.set('tab', 'points');
		}
		url.searchParams.delete('page');
		void goto(`${resolve('/(protected)/admin/bunpou')}${url.search}` as ResolvedPathname, {
			keepFocus: true,
			noScroll: true
		});
	}

	function updateFilter(key: 'level' | 'status' | 'topic_id', value: string) {
		const url = new URL(page.url);
		if (value === 'all') {
			url.searchParams.delete(key);
		} else {
			url.searchParams.set(key, value);
		}
		url.searchParams.delete('page');
		void goto(`${resolve('/(protected)/admin/bunpou')}${url.search}` as ResolvedPathname, {
			keepFocus: true,
			noScroll: true,
			replaceState: true
		});
	}

	async function confirmDelete() {
		if (busy) return;
		busy = true;
		errorMessage = '';
		noticeMessage = '';
		try {
			if (deletingTopic) {
				await deleteGrammarAdminTopicUseCase.exec(deletingTopic.id);
				noticeMessage = `Bab “${deletingTopic.title}” berhasil dihapus.`;
			} else if (deletingPoint) {
				await deleteGrammarAdminPointUseCase.exec(deletingPoint.id);
				noticeMessage = `Pola “${deletingPoint.pattern}” berhasil dihapus.`;
			}
			deleteOpen = false;
			deletingTopic = null;
			deletingPoint = null;
			await invalidate('grammar:admin-list');
		} catch (cause) {
			errorMessage = cause instanceof Error ? cause.message : 'Gagal menghapus data.';
			if (cause instanceof GrammarApiError && cause.status === 401) {
				await goto(resolve('/signin'));
			}
		} finally {
			busy = false;
		}
	}
</script>

<div class="flex flex-col space-y-6">
	<ManagementPageHeader
		title="Bunpou - Tata Bahasa"
		description="Kelola bab tata bahasa, pola kalimat, rumus koneksi, penjelasan HTML, contoh ber-furigana, dan latihan."
	>
		{#snippet actions()}
			<div class="inline-flex rounded-xl border bg-card p-1" role="tablist" aria-label="Tab admin bunpou">
				<button
					type="button"
					role="tab"
					aria-selected={tab === 'topics'}
					onclick={() => switchTab('topics')}
					class={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
						tab === 'topics'
							? 'bg-primary text-primary-foreground shadow-xs'
							: 'text-muted-foreground hover:text-foreground'
					}`}
				>
					<BookText class="size-3.5" aria-hidden="true" />
					Bab / Topik
				</button>
				<button
					type="button"
					role="tab"
					aria-selected={tab === 'points'}
					onclick={() => switchTab('points')}
					class={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
						tab === 'points'
							? 'bg-primary text-primary-foreground shadow-xs'
							: 'text-muted-foreground hover:text-foreground'
					}`}
				>
					<ListTree class="size-3.5" aria-hidden="true" />
					Pola Kalimat
				</button>
			</div>
		{/snippet}
	</ManagementPageHeader>

	{#if errorMessage}
		<p class="rounded-lg border p-4 text-sm border-destructive text-destructive" role="alert">{errorMessage}</p>
	{/if}
	{#if noticeMessage}
		<p
			class="rounded-lg border p-4 text-sm border-emerald-200 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
			role="status"
		>
			{noticeMessage}
		</p>
	{/if}

	{#if tab === 'topics'}
		<DataTable
			data={topics}
			columns={topicColumns}
			meta={topicsMeta}
			getRowAttributes={(row) => ({ 'data-grammar-topic-id': row.id })}
			searchPlaceholder="Cari bab tata bahasa..."
			emptyMessage={topics.length ? 'Bab tidak ditemukan' : 'Belum ada bab tata bahasa'}
		>
			{#snippet headerActions()}
				<div class="flex w-full flex-wrap items-center justify-between gap-2">
					<div class="flex flex-wrap items-center gap-2">
						<ManagementSelect
							aria-label="Filter level JLPT"
							value={currentLevel}
							options={[
								{ value: 'all', label: 'Semua level' },
								...GRAMMAR_LEVELS.map((value) => ({ value, label: value }))
							]}
							class="h-9 bg-background text-muted-foreground sm:w-36"
							onchange={(val: string) => updateFilter('level', val)}
						/>
						<ManagementSelect
							aria-label="Filter status publikasi"
							value={currentStatus}
							options={[
								{ value: 'all', label: 'Semua status' },
								{ value: 'draft', label: 'Draft' },
								{ value: 'published', label: 'Terpublikasi' }
							]}
							class="h-9 bg-background text-muted-foreground sm:w-40"
							onchange={(val: string) => updateFilter('status', val)}
						/>
					</div>

					<Button href={resolve('/(protected)/admin/bunpou/topics/[id]', { id: 'new' })} class="gap-1.5">
						<Plus class="size-4" />
						Buat Bab
					</Button>
				</div>
			{/snippet}
		</DataTable>
	{:else}
		<DataTable
			data={points}
			columns={pointColumns}
			meta={pointsMeta}
			getRowAttributes={(row) => ({ 'data-grammar-point-id': row.id })}
			searchPlaceholder="Cari pola atau arti..."
			emptyMessage={points.length ? 'Pola tidak ditemukan' : 'Belum ada pola tata bahasa'}
		>
			{#snippet headerActions()}
				<div class="flex w-full flex-wrap items-center justify-between gap-2">
					<div class="flex flex-wrap items-center gap-2">
						<ManagementSelect
							aria-label="Filter level JLPT"
							value={currentLevel}
							options={[
								{ value: 'all', label: 'Semua level' },
								...GRAMMAR_LEVELS.map((value) => ({ value, label: value }))
							]}
							class="h-9 bg-background text-muted-foreground sm:w-36"
							onchange={(val: string) => updateFilter('level', val)}
						/>
						<div class="w-full sm:w-52">
							<ManagementAsyncSelect
								id="grammar-topic-filter"
								label="Filter bab"
								hideLabel
								placeholder="Cari bab..."
								value={topicFilterValue}
								search={searchGrammarAdminTopics}
								onValueChange={(option) => updateFilter('topic_id', option?.value ?? 'all')}
							/>
						</div>
						<ManagementSelect
							aria-label="Filter status publikasi"
							value={currentStatus}
							options={[
								{ value: 'all', label: 'Semua status' },
								{ value: 'draft', label: 'Draft' },
								{ value: 'published', label: 'Terpublikasi' }
							]}
							class="h-9 bg-background text-muted-foreground sm:w-40"
							onchange={(val: string) => updateFilter('status', val)}
						/>
					</div>

					<Button href={resolve('/(protected)/admin/bunpou/points/[id]', { id: 'new' })} class="gap-1.5">
						<Plus class="size-4" />
						Buat Pola
					</Button>
				</div>
			{/snippet}
		</DataTable>
	{/if}
</div>

<Dialog.Root bind:open={deleteOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>
				{deletingTopic ? 'Hapus bab tata bahasa?' : 'Hapus pola tata bahasa?'}
			</Dialog.Title>
			<Dialog.Description>
				{#if deletingTopic}
					Bab “{deletingTopic.title}” beserta seluruh pola dan kartu SRS terkait akan dihapus.
				{:else if deletingPoint}
					Pola “{deletingPoint.pattern}” beserta contoh dan kartu SRS terkait akan dihapus.
				{/if}
			</Dialog.Description>
		</Dialog.Header>
		<Dialog.Footer>
			<Button variant="outline" disabled={busy} onclick={() => (deleteOpen = false)}>Batal</Button>
			<Button variant="destructive" disabled={busy} onclick={confirmDelete}>
				{busy ? 'Menghapus...' : 'Hapus'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
