<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import { jlptAdminRepository } from '$dependencies/jlpt.dependency';
	import {
		JLPT_MONDAI_META,
		JLPT_MONDAI_TYPES,
		JLPT_QUESTION_LEVELS,
		JLPT_SECTION_META,
		JLPT_SECTIONS,
		getMondaiMeta,
		type JlptAdminQuestionSummary
	} from '../../domain/entities/jlpt.entity';
	import {
		BookOpenText,
		ChevronLeft,
		ChevronRight,
		Edit,
		Package,
		Plus,
		Search,
		Trash2,
		Volume2
	} from 'lucide-svelte';

	interface Props {
		items: JlptAdminQuestionSummary[];
		meta: PaginationMeta;
		filters: {
			level: string;
			section: string;
			mondai_type: string;
			usage: string;
			search: string;
		};
	}

	let { items, meta, filters }: Props = $props();

	let level = $state('');
	let section = $state('');
	let mondaiType = $state('');
	let usage = $state('');
	let search = $state('');
	let deletingId = $state<string | null>(null);

	$effect(() => {
		level = filters.level;
		section = filters.section;
		mondaiType = filters.mondai_type;
		usage = filters.usage;
		search = filters.search;
	});

	const availableMondaiOptions = $derived(
		JLPT_MONDAI_TYPES.filter((m) => !section || JLPT_MONDAI_META[m].section === section)
	);

	function applyFilters(page = 1) {
		const params = new SvelteURLSearchParams();
		if (level) params.set('level', level);
		if (section) params.set('section', section);
		if (mondaiType) params.set('mondai_type', mondaiType);
		if (usage) params.set('usage', usage);
		if (search.trim()) params.set('search', search.trim());
		if (page > 1) params.set('page', String(page));
		const qs = params.toString();
		goto(resolve(`/admin/jlpt/questions${qs ? `?${qs}` : ''}` as Pathname), {
			keepFocus: true,
			noScroll: true
		});
	}

	async function handleDelete(item: JlptAdminQuestionSummary) {
		if (!confirm(`Hapus soal "${item.prompt_text.slice(0, 60)}"?`)) return;
		deletingId = item.id;
		try {
			await jlptAdminRepository.deleteQuestion(item.id);
			toast.success('Soal JLPT berhasil dihapus.');
			await invalidate('jlpt:admin-questions');
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal menghapus soal JLPT.');
		} finally {
			deletingId = null;
		}
	}
</script>

<div class="space-y-6">
	<ManagementPageHeader
		title="Bank Soal JLPT"
		description="Kelola bank soal JLPT (N5–N1) untuk Simulasi Mock dan Placement Test."
	>
		{#snippet actions()}
			<Button variant="outline" href={resolve('/admin/jlpt/stimulus-groups')}>
				<BookOpenText class="mr-1.5 size-4" aria-hidden="true" />
				Grup Stimulus
			</Button>
			<Button variant="outline" href={resolve('/admin/jlpt/packages')}>
				<Package class="mr-1.5 size-4" aria-hidden="true" />
				Paket Mock JLPT
			</Button>
			<Button href={resolve('/admin/jlpt/questions/new')}>
				<Plus class="mr-1.5 size-4" aria-hidden="true" />
				Tambah Soal
			</Button>
		{/snippet}
	</ManagementPageHeader>

	<Card.Root>
		<Card.Content class="space-y-4 pt-6">
			<form
				class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
				onsubmit={(e) => {
					e.preventDefault();
					applyFilters(1);
				}}
			>
				<div class="relative lg:col-span-2">
					<Search
						class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
					/>
					<Input bind:value={search} placeholder="Cari teks soal..." class="pl-9" />
				</div>

				<select
					bind:value={level}
					onchange={() => applyFilters(1)}
					aria-label="Filter Level"
					class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
				>
					<option value="">Semua Level</option>
					{#each JLPT_QUESTION_LEVELS as lv (lv)}
						<option value={lv}>{lv === 'KANA' ? 'Kana (Placement)' : lv}</option>
					{/each}
				</select>

				<select
					bind:value={section}
					onchange={() => {
						mondaiType = '';
						applyFilters(1);
					}}
					aria-label="Filter Section"
					class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
				>
					<option value="">Semua Bagian</option>
					{#each JLPT_SECTIONS as sec (sec)}
						<option value={sec}>{JLPT_SECTION_META[sec].label}</option>
					{/each}
				</select>

				<select
					bind:value={mondaiType}
					onchange={() => applyFilters(1)}
					aria-label="Filter Tipe Mondai"
					class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
				>
					<option value="">Semua Tipe Mondai</option>
					{#each availableMondaiOptions as mt (mt)}
						<option value={mt}>{JLPT_MONDAI_META[mt].label}</option>
					{/each}
				</select>

				<select
					bind:value={usage}
					onchange={() => applyFilters(1)}
					aria-label="Filter Penggunaan"
					class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
				>
					<option value="">Semua Penggunaan</option>
					<option value="mock">Mock Test</option>
					<option value="placement">Placement Test</option>
				</select>
			</form>

			{#if items.length === 0}
				<div
					class="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center text-sm text-muted-foreground"
				>
					Belum ada soal JLPT yang cocok dengan filter ini.
				</div>
			{:else}
				<div class="overflow-x-auto rounded-lg border border-border">
					<table class="w-full text-left text-sm">
						<thead
							class="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase"
						>
							<tr>
								<th class="px-4 py-3">Level / Bagian</th>
								<th class="px-4 py-3">Tipe Mondai</th>
								<th class="px-4 py-3">Soal</th>
								<th class="px-4 py-3">Penggunaan</th>
								<th class="px-4 py-3">Paket Mock</th>
								<th class="px-4 py-3 text-right">Aksi</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-border">
							{#each items as item (item.id)}
								{@const mondai = getMondaiMeta(item.mondai_type)}
								<tr class="hover:bg-muted/20">
									<td class="px-4 py-3 whitespace-nowrap">
										<div class="flex items-center gap-1.5">
											<Badge variant="outline" class="font-semibold">{item.level}</Badge>
											<span class="text-xs text-muted-foreground">
												{JLPT_SECTION_META[item.section]?.label ?? item.section}
											</span>
										</div>
									</td>
									<td class="px-4 py-3 whitespace-nowrap">
										<div class="text-xs font-medium text-foreground">{mondai.label}</div>
										<div class="text-[11px] text-muted-foreground">{mondai.japaneseLabel}</div>
									</td>
									<td class="max-w-md px-4 py-3">
										<p class="line-clamp-2 text-sm text-foreground">{item.prompt_text}</p>
										<div class="mt-1 flex flex-wrap items-center gap-1.5">
											{#if item.stimulus_group_title}
												<Badge variant="secondary" class="text-[10px]">
													Stimulus: {item.stimulus_group_title}
												</Badge>
											{/if}
											{#if item.has_audio}
												<Badge variant="outline" class="gap-1 text-[10px]">
													<Volume2 class="size-3" />
													Audio
												</Badge>
											{/if}
											<span class="text-[11px] text-muted-foreground">
												Bobot: {item.points_weight}
											</span>
										</div>
									</td>
									<td class="px-4 py-3 whitespace-nowrap">
										<Badge variant={item.usage === 'mock' ? 'default' : 'secondary'}>
											{item.usage === 'mock' ? 'Mock' : 'Placement'}
										</Badge>
									</td>
									<td class="px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">
										{item.assigned_package_title || '—'}
									</td>
									<td class="px-4 py-3 text-right whitespace-nowrap">
										<div class="inline-flex items-center gap-1">
											<Button
												size="sm"
												variant="ghost"
												href={resolve(`/admin/jlpt/questions/${item.id}` as Pathname)}
											>
												<Edit class="size-4" aria-hidden="true" />
												<span class="sr-only">Edit</span>
											</Button>
											<Button
												size="sm"
												variant="ghost"
												class="text-destructive hover:text-destructive"
												disabled={deletingId === item.id || Boolean(item.assigned_package_id)}
												title={item.assigned_package_id
													? 'Lepas soal dari paket mock terlebih dahulu'
													: 'Hapus soal'}
												onclick={() => void handleDelete(item)}
											>
												<Trash2 class="size-4" aria-hidden="true" />
												<span class="sr-only">Hapus</span>
											</Button>
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>

				<div class="flex items-center justify-between pt-2 text-xs text-muted-foreground">
					<span>
						Halaman {meta.page} dari {meta.total_pages} ({meta.total} soal)
					</span>
					<div class="flex items-center gap-2">
						<Button
							size="sm"
							variant="outline"
							disabled={meta.page <= 1}
							onclick={() => applyFilters(meta.page - 1)}
						>
							<ChevronLeft class="size-4" />
							Sebelumnya
						</Button>
						<Button
							size="sm"
							variant="outline"
							disabled={meta.page >= meta.total_pages}
							onclick={() => applyFilters(meta.page + 1)}
						>
							Berikutnya
							<ChevronRight class="size-4" />
						</Button>
					</div>
				</div>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
