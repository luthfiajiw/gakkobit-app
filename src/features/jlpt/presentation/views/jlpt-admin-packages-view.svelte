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
	import * as Select from '$lib/components/ui/select';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import {
	deleteJlptAdminPackageUseCase
} from '$dependencies/jlpt.dependency';
	import { JLPT_LEVELS, type JlptAdminPackageSummary } from '../../domain/entities/jlpt.entity';
	import { BookOpenText, Clock, SquarePen as Edit, Plus, Search, Sparkles, Trash as Trash2 } from '@lucide/svelte';

	interface Props {
		items: JlptAdminPackageSummary[];
		meta: PaginationMeta;
		filters: {
			level: string;
			search: string;
		};
	}

	let { items, meta, filters }: Props = $props();

	const allLevels = '__all__';
	const levelOptions = [
		{ value: allLevels, label: 'Semua Level' },
		...JLPT_LEVELS.map((value) => ({ value, label: value }))
	];

	let level = $state('');
	let search = $state('');
	let deletingId = $state<string | null>(null);

	$effect(() => {
		level = filters.level;
		search = filters.search;
	});

	function applyFilters(page = 1) {
		const params = new SvelteURLSearchParams();
		if (level) params.set('level', level);
		if (search.trim()) params.set('search', search.trim());
		if (page > 1) params.set('page', String(page));
		const qs = params.toString();
		goto(resolve(`/admin/jlpt/packages${qs ? `?${qs}` : ''}` as Pathname), {
			keepFocus: true,
			noScroll: true
		});
	}

	async function handleDelete(pkg: JlptAdminPackageSummary) {
		if (!confirm(`Hapus paket mock "${pkg.title}"?`)) return;
		deletingId = pkg.id;
		try {
			await deleteJlptAdminPackageUseCase.exec(pkg.id);
			toast.success('Paket mock JLPT berhasil dihapus.');
			await invalidate('jlpt:admin-packages');
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal menghapus paket mock.');
		} finally {
			deletingId = null;
		}
	}
</script>

<div class="space-y-6">
	<ManagementPageHeader
		title="Paket Mock JLPT"
		description="Kurasi paket simulasi resmi JLPT (N5–N1) dengan sesi berwaktu dan bobot poin per soal."
	>
		{#snippet actions()}
			<Button variant="outline" href={resolve('/admin/jlpt/questions')}>
				<BookOpenText class="mr-1.5 size-4" />
				Bank Soal JLPT
			</Button>
			<Button href={resolve('/admin/jlpt/packages/new')}>
				<Plus class="mr-1.5 size-4" />
				Buat Paket Mock
			</Button>
		{/snippet}
	</ManagementPageHeader>

	<Card.Root>
		<Card.Content class="space-y-4 pt-6">
			<form
				class="grid grid-cols-1 gap-3 sm:grid-cols-3"
				onsubmit={(e) => {
					e.preventDefault();
					applyFilters(1);
				}}
			>
				<div class="relative sm:col-span-2">
					<Search
						class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
					/>
					<Input bind:value={search} placeholder="Cari kode atau judul paket..." class="pl-9" />
				</div>
				<Select.Root
					type="single"
					items={levelOptions}
					value={level || allLevels}
					onValueChange={(value) => {
						level = value === allLevels ? '' : value;
						applyFilters(1);
					}}
				>
					<Select.Trigger aria-label="Filter Level" class="h-9 w-full">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each levelOptions as { value, label } (value)}
							<Select.Item {value} {label}>{label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</form>

			{#if items.length === 0}
				<div
					class="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center text-sm text-muted-foreground"
				>
					Belum ada paket mock JLPT.
				</div>
			{:else}
				<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
					{#each items as pkg (pkg.id)}
						<div
							class="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5"
						>
							<div class="space-y-2">
								<div class="flex flex-wrap items-center justify-between gap-2">
									<div class="flex flex-wrap items-center gap-1.5">
										<Badge variant="outline" class="font-bold">{pkg.level}</Badge>
										<Badge variant={pkg.is_published ? 'default' : 'secondary'}>
											{pkg.is_published ? 'Terbit' : 'Draf'}
										</Badge>
										{#if pkg.is_free_teaser}
											<Badge
												variant="outline"
												class="gap-1 border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
											>
												<Sparkles class="size-3" />
												Gratis (Teaser)
											</Badge>
										{/if}
									</div>
									<span class="font-mono text-xs text-muted-foreground">{pkg.code}</span>
								</div>

								<h3 class="text-base font-bold text-foreground">{pkg.title}</h3>
								{#if pkg.description}
									<p class="line-clamp-2 text-xs text-muted-foreground">{pkg.description}</p>
								{/if}
							</div>

							<div
								class="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3"
							>
								<div class="flex items-center gap-3 text-xs text-muted-foreground">
									<span>{pkg.total_questions} soal</span>
									<span class="inline-flex items-center gap-1">
										<Clock class="size-3.5" />
										{pkg.total_duration_minutes} menit
									</span>
								</div>
								<div class="flex items-center gap-1.5">
									<Button
										size="sm"
										variant="outline"
										href={resolve(`/admin/jlpt/packages/${pkg.id}` as Pathname)}
									>
										<Edit class="mr-1.5 size-3.5" />
										Susun Paket
									</Button>
									<Button
										size="sm"
										variant="ghost"
										class="text-destructive hover:text-destructive"
										disabled={deletingId === pkg.id}
										onclick={() => void handleDelete(pkg)}
									>
										<Trash2 class="size-4" />
									</Button>
								</div>
							</div>
						</div>
					{/each}
				</div>
				<p class="text-xs text-muted-foreground">
					Total {meta.total} paket mock.
				</p>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
