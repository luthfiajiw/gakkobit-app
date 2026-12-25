<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import {
		ArrowDown,
		ArrowRight,
		ArrowUp,
		BookOpen,
		Check,
		CircleQuestionMark as CircleHelp,
		ClipboardList,
		Eye,
		GripVertical,
		LibraryBig,
		ListChecks,
		LockKeyhole,
		Package,
		Pencil,
		Plus,
		Search,
		Trash as Trash2,
		X
	} from '@lucide/svelte';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import * as Select from '$lib/components/ui/select';
	import { Textarea } from '$lib/components/ui/textarea';
	import {
		listCourseActivitiesUseCase,
		saveCourseActivitiesUseCase,
		searchCourseActivityItemsUseCase
	} from '$dependencies/course.dependency';
	import { V4RequestError } from '$lib/api/v4-request';
	import type {
		ActivityParent,
		ActivityItem,
		CourseActivity,
		SearchResult
	} from '../../domain/entities/course-activity.entity';

	let { id, parent }: { id: string; parent: ActivityParent } = $props();
	const activityTypeId = $props.id();
	const names: Record<string, string> = {
		kotoba: 'Kotoba',
		kanji: 'Kanji',
		grammar: 'Bunpou',
		reading: 'Dokkai',
		listening: 'Choukai',
		speaking: 'Shadowing'
	};
	const activityTypes = Object.entries(names).map(([value, label]) => ({ value, label }));
	const descriptions: Record<string, string> = {
		kotoba: 'kosakata',
		kanji: 'kanji',
		grammar: 'pola tata bahasa',
		reading: 'bacaan',
		listening: 'set menyimak',
		speaking: 'kata dan kalimat untuk ditirukan'
	};
	const pageSize = 30;
	const key = (item: ActivityItem) => [item.source_type, item.source_id, item.item_key].join('/');
	const prerequisite = $derived(
		parent === 'module'
			? 'Modul ini selesai, termasuk ujian jika diwajibkan.'
			: 'Pelajaran ini selesai.'
	);

	let rows = $state.raw<CourseActivity[]>([]);
	let draft = $state<CourseActivity>();
	let editing = $state<number | null>(null);
	let pickMode = $state<CourseActivity['selection_mode']>('custom');
	let query = $state('');
	let page = $state(1);
	let onlyUnmapped = $state(false);
	let result = $state.raw<SearchResult>();
	let searchFailed = $state(false);
	let searchRetry = $state(0);
	let loadState = $state<'loading' | 'ready' | 'disabled' | 'error'>('loading');
	let saving = $state(false);
	let loadingPackage = $state(false);
	let preview = $state(false);
	let drag = $state<number | null>(null);
	let notice = $state('');
	let error = $state('');
	let titleInput = $state<HTMLInputElement | null>(null);
	let addButton = $state<HTMLButtonElement | HTMLAnchorElement | null>(null);
	const published = $derived(rows.filter((row) => row.is_published));
	const packages = $derived([
		...new Map(result?.items.map((item) => [item.package_id, item])).values()
	]);
	const selected = $derived(new Set(draft?.items.map(key)));
	const activePackage = $derived(draft?.package_id || draft?.items[0]?.package_id);

	async function load() {
		loadState = 'loading';
		try {
			rows = await listCourseActivitiesUseCase.exec(id, parent);
			loadState = 'ready';
		} catch (e) {
			loadState = e instanceof V4RequestError && e.status === 404 ? 'disabled' : 'error';
		}
	}
	onMount(() => {
		void load();
	});

	$effect(() => {
		const kind = draft?.activity_type;
		const text = query;
		const index = page;
		const unmapped = pickMode === 'custom' && onlyUnmapped;
		void searchRetry; // Retrying uses the same query and page.
		result = undefined;
		searchFailed = false;
		if (!kind) return;
		let active = true;
		const timer = setTimeout(() => {
			void searchCourseActivityItemsUseCase.exec(id, parent, kind, text.trim(), index, '', unmapped).then(
				(data) => {
					if (active) result = data;
				},
				() => {
					if (active) searchFailed = true;
				}
			);
		}, 250);
		return () => {
			active = false;
			clearTimeout(timer);
		};
	});

	async function openEditor(index: number | null = null) {
		const row = index === null ? undefined : rows[index];
		draft = row
			? { ...row, items: row.items.map((item) => ({ ...item })) }
			: {
					title: '',
					description: '',
					activity_type: 'kotoba',
					estimated_minutes: 5,
					is_published: false,
					selection_mode: 'custom',
					items: []
				};
		editing = index;
		pickMode = draft.selection_mode;
		query = '';
		page = 1;
		onlyUnmapped = false;
		error = '';
		notice = '';
		preview = false;
		await tick();
		titleInput?.focus();
	}

	async function closeEditor() {
		draft = undefined;
		error = '';
		await tick();
		addButton?.focus();
	}

	function changeMode(mode: CourseActivity['selection_mode']) {
		pickMode = mode;
		page = 1;
		error = '';
		if (mode === 'custom' && draft) {
			draft.selection_mode = 'custom';
			draft.package_id = undefined;
		}
	}

	function move<T>(items: readonly T[], from: number, to: number) {
		const reordered = [...items];
		reordered.splice(to, 0, ...reordered.splice(from, 1));
		return reordered;
	}

	async function choosePackage(row: CourseActivity, pack: string) {
		error = '';
		loadingPackage = true;
		try {
			const data = await searchCourseActivityItemsUseCase.exec(id, parent, row.activity_type, '', 1, pack);
			if (data.items.length === 0) {
				error = 'Paket ini tidak lagi tersedia. Pilih paket lain.';
				return;
			}
			row.items = data.items;
			row.selection_mode = 'package';
			row.package_id = pack;
		} catch {
			error = 'Paket gagal dimuat. Coba pilih paket ini lagi.';
		} finally {
			loadingPackage = false;
		}
	}

	async function persist(next: CourseActivity[], success: string) {
		if (saving) return false;
		error = '';
		notice = '';
		saving = true;
		try {
			rows = await saveCourseActivitiesUseCase.exec(id, parent, next);
			notice = success;
			return true;
		} catch (e) {
			error = e instanceof Error ? e.message : 'Perubahan gagal disimpan. Coba lagi.';
			return false;
		} finally {
			saving = false;
		}
	}

	async function saveActivity(event: SubmitEvent) {
		event.preventDefault();
		if (!draft || saving || loadingPackage) return;
		if (
			!draft.title.trim() ||
			!Number.isInteger(draft.estimated_minutes) ||
			draft.estimated_minutes < 0 ||
			draft.estimated_minutes > 180
		) {
			error = 'Isi judul dan masukkan durasi antara 0–180 menit.';
			return;
		}
		if (!draft.items.length || draft.selection_mode !== pickMode) {
			error =
				pickMode === 'package'
					? 'Pilih satu paket latihan terlebih dahulu.'
					: 'Pilih minimal satu item latihan.';
			return;
		}
		const row = { ...$state.snapshot(draft), title: draft.title.trim() };
		const next = [...rows];
		if (editing === null) next.push(row);
		else next[editing] = row;
		if (await persist(next, row.is_published ? 'Latihan diterbitkan.' : 'Draf latihan disimpan.')) {
			await closeEditor();
		}
	}

	function reorder(from: number, to: number) {
		if (from !== to && from >= 0 && from < rows.length && to >= 0 && to < rows.length) {
			void persist(move(rows, from, to), 'Urutan latihan disimpan.');
		}
	}

	function archive(index: number) {
		if (confirm(`Arsipkan “${rows[index].title}”? Riwayat belajar siswa tetap tersimpan.`)) {
			void persist(
				rows.filter((_, i) => i !== index),
				'Latihan diarsipkan.'
			);
		}
	}
</script>

{#if loadState !== 'disabled'}
	<Card.Root role="region" aria-label="Latihan pendukung" class="gap-0 p-0">
		<Card.Header
			class="flex flex-wrap items-center justify-between gap-3 border-b p-3 sm:px-4 [.border-b]:pb-3"
		>
			<h2 class="flex items-center gap-2 text-sm font-medium">
				<BookOpen class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
				Latihan pendukung
			</h2>
			{#if loadState === 'ready' && !draft && rows.length}
				<Button bind:ref={addButton} size="sm" disabled={saving} onclick={() => openEditor()}>
					<Plus aria-hidden="true" /> Tambah latihan
				</Button>
			{/if}
		</Card.Header>

		{#if loadState === 'loading'}
			<Card.Content class="p-4 text-muted-foreground" role="status">
				Memuat latihan pendukung…
			</Card.Content>
		{:else if loadState === 'error'}
			<Card.Content class="flex flex-wrap items-center justify-between gap-3 p-4">
				<p role="alert">Latihan pendukung belum dapat dimuat.</p>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Card.Content>
		{:else}
			<Card.Content
				class="space-y-1 px-5 pt-4 text-xs leading-relaxed text-muted-foreground sm:px-6"
			>
				<p>Tambahkan latihan opsional yang akan muncul di Jalur Belajar.</p>
				<p class="flex items-start gap-1.5 font-medium">
					<LockKeyhole class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
					<span>Prasyarat siswa: {prerequisite}</span>
				</p>
			</Card.Content>
			{#if draft}
				{@const row = draft}
				<form
					aria-label={editing === null ? 'Tambah latihan pendukung' : 'Edit latihan pendukung'}
					onsubmit={saveActivity}
				>
					<fieldset disabled={saving || loadingPackage} class="min-w-0 space-y-6 p-5 sm:p-6">
						<div>
							<h3 class="text-base font-bold">
								{editing === null ? 'Tambah latihan baru' : 'Edit latihan'}
							</h3>
							<p class="mt-1 text-sm text-muted-foreground">
								Atur detail latihan, pilih konten, lalu tentukan status publikasinya.
							</p>
						</div>
						<section class="space-y-3">
							<h4 class="text-sm font-bold">1. Detail latihan</h4>
							<div
								class="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_8rem]"
							>
								<label class="grid gap-1.5 text-sm font-medium">
									Judul latihan
									<Input
										bind:ref={titleInput}
										bind:value={row.title}
										required
										maxlength={150}
										placeholder="Contoh: Kosakata perkenalan"
									/>
								</label>
								<div class="grid gap-1.5 text-sm font-medium">
									<label for={activityTypeId}>Jenis latihan</label>
									<Select.Root
										type="single"
										items={activityTypes}
										value={row.activity_type}
										disabled={editing !== null || saving || loadingPackage}
										onValueChange={(value) => {
											row.activity_type = value;
											row.items = [];
											row.package_id = undefined;
											row.selection_mode = 'custom';
											page = 1;
											query = '';
											error = '';
										}}
									>
										<Select.Trigger id={activityTypeId} class="w-full min-w-0">
											<Select.Value />
										</Select.Trigger>
										<Select.Content>
											{#each activityTypes as activityType (activityType.value)}
												<Select.Item value={activityType.value} label={activityType.label}>
													{activityType.label}
												</Select.Item>
											{/each}
										</Select.Content>
									</Select.Root>
								</div>
								<label class="grid gap-1.5 text-sm font-medium">
									Durasi (menit)
									<Input
										type="number"
										bind:value={row.estimated_minutes}
										min={0}
										max={180}
										required
									/>
									<span class="text-xs font-normal text-muted-foreground">
										0 jika tanpa estimasi.
									</span>
								</label>
							</div>
							<label class="grid gap-1.5 text-sm font-medium">
								<span>
									Instruksi <span class="font-normal text-muted-foreground">(opsional)</span>
								</span>
								<Textarea
									bind:value={row.description}
									rows={2}
									placeholder="Apa yang sebaiknya siswa latih?"
								/>
							</label>
						</section>

						<section class="space-y-3 border-t pt-5">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<h4 class="text-sm font-bold">2. Pilih konten {names[row.activity_type]}</h4>
								<Badge variant="secondary">{row.items.length} item dipilih</Badge>
							</div>
							<div class="grid gap-2 sm:grid-cols-2" role="group" aria-label="Cara memilih konten">
								{#each ['custom', 'package'] as mode (mode)}
									{@const isPackage = mode === 'package'}
									<Button
										variant="outline"
										data-flat
										class="h-auto justify-start gap-3 px-3 py-2.5 text-left whitespace-normal aria-pressed:border-primary aria-pressed:bg-primary/8"
										aria-pressed={pickMode === mode}
										onclick={() => changeMode(isPackage ? 'package' : 'custom')}
									>
										{#if isPackage}<Package aria-hidden="true" />{:else}<ListChecks
												aria-hidden="true"
											/>{/if}
										<span class="min-w-0 flex-1">
											<span class="block">
												{isPackage ? 'Gunakan satu paket' : 'Pilih item satu per satu'}
											</span>
											<span class="block text-xs font-normal text-muted-foreground">
												{isPackage
													? 'Ambil semua item dalam satu paket.'
													: 'Gabungkan item dari satu atau beberapa paket.'}
											</span>
										</span>
										{#if pickMode === mode}<Check
												class="text-primary-ink"
												aria-hidden="true"
											/>{/if}
									</Button>
								{/each}
							</div>

							<div class="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
								<div class="min-w-0 overflow-hidden rounded-xl border">
									<div class="space-y-2 border-b bg-muted/30 p-3">
										<label class="relative block">
											<Search
												class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
												aria-hidden="true"
											/>
											<Input
												type="search"
												aria-label={pickMode === 'package' ? 'Cari paket' : 'Cari item'}
												placeholder={pickMode === 'package'
													? 'Cari nama topik atau paket…'
													: `Cari ${descriptions[row.activity_type]}…`}
												class="pl-9"
												bind:value={query}
												oninput={() => (page = 1)}
												onkeydown={(event) => {
													if (event.key === 'Enter') event.preventDefault();
												}}
											/>
										</label>
										{#if pickMode === 'custom'}
											<label class="flex items-center gap-2 text-xs text-muted-foreground">
												<input
													type="checkbox"
													class="size-4 accent-primary"
													bind:checked={onlyUnmapped}
													onchange={() => (page = 1)}
												/>
												Hanya item belum dipetakan
											</label>
										{:else}
											<p class="text-xs text-muted-foreground">
												Paket yang dipilih mengganti daftar item saat ini.
											</p>
										{/if}
									</div>
									{#if searchFailed}
										<div class="space-y-2 p-4">
											<p class="text-sm" role="alert">Pencarian gagal dimuat.</p>
											<Button variant="outline" size="sm" onclick={() => searchRetry++}>
												Coba lagi
											</Button>
										</div>
									{:else if !result}
										<p class="p-4 text-sm text-muted-foreground" role="status">Memuat konten…</p>
									{:else if result.total === 0}
										<p class="p-4 text-sm text-muted-foreground">
											{query.trim() || (pickMode === 'custom' && onlyUnmapped)
												? 'Tidak ada hasil. Coba kata kunci lain atau ubah filter.'
												: 'Belum ada konten terbit untuk jenis latihan ini pada level kursus.'}
										</p>
									{:else}
										<ul class="max-h-64 divide-y overflow-y-auto">
											{#if pickMode === 'package'}
												{#each packages as item (item.package_id)}
													<li class="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
														<span class="min-w-0 text-sm font-semibold break-words">
															{item.package_title}
														</span>
														{#if row.selection_mode === 'package' && activePackage === item.package_id}
															<Badge variant="secondary">Dipilih</Badge>
														{:else}
															<Button
																variant="outline"
																size="sm"
																aria-label={`Gunakan paket ${item.package_title}`}
																onclick={() => choosePackage(row, item.package_id)}
															>
																Gunakan paket
															</Button>
														{/if}
													</li>
												{/each}
											{:else}
												{#each result.items as item (key(item))}
													<li>
														<label
															class="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-muted/50"
														>
															<input
																type="checkbox"
																class="mt-0.5 size-4 shrink-0 accent-primary"
																checked={selected.has(key(item))}
																onchange={(event) => {
																	if (event.currentTarget.checked) row.items.push(item);
																	else
																		row.items = row.items.filter(
																			(entry) => key(entry) !== key(item)
																		);
																}}
															/>
															<span class="min-w-0 text-sm break-words">
																<strong>{item.label}</strong>
																{item.detail ? ` · ${item.detail}` : ''}
																<span class="block text-xs text-muted-foreground">
																	{item.package_title}{item.mapped ? ' · Sudah dipakai' : ''}
																</span>
															</span>
														</label>
													</li>
												{/each}
											{/if}
										</ul>
										<div
											class="flex flex-wrap items-center justify-between gap-2 border-t p-2 text-xs text-muted-foreground"
										>
											<span>
												{result.total} item cocok{pickMode === 'package'
													? ' · Paket dikelompokkan per halaman'
													: ''}
											</span>
											{#if result.total > pageSize}
												<div class="flex items-center gap-2">
													<Button
														variant="ghost"
														size="sm"
														disabled={page === 1}
														onclick={() => page--}
													>
														Sebelumnya
													</Button>
													<span>{page}</span>
													<Button
														variant="ghost"
														size="sm"
														disabled={page * pageSize >= result.total}
														onclick={() => page++}
													>
														Berikutnya
													</Button>
												</div>
											{/if}
										</div>
									{/if}
								</div>

								<div class="min-w-0 overflow-hidden rounded-xl border bg-muted/20">
									<div
										class="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5"
									>
										<p class="text-sm font-semibold">Item terpilih</p>
										{#if row.selection_mode === 'package' && activePackage && pickMode === 'package'}
											<Button
												variant="outline"
												size="sm"
												onclick={() => choosePackage(row, activePackage)}
											>
												Sinkronkan paket
											</Button>
										{/if}
									</div>
									{#if row.selection_mode === 'package' && row.items[0]?.package_title}
										<p class="px-3 pt-2 text-xs text-muted-foreground">
											Paket: {row.items[0].package_title} · Isi paket tidak berubah sampai disinkronkan.
										</p>
									{/if}
									{#if row.items.length}
										<ol class="max-h-64 divide-y overflow-y-auto px-3">
											{#each row.items as item, i (key(item))}
												<li class="flex flex-wrap items-center justify-between gap-1 py-2">
													<span class="min-w-0 text-sm break-words">
														<span class="mr-1 text-xs text-muted-foreground">{i + 1}.</span>
														{item.label ?? 'Item tidak tersedia'}
													</span>
													<div class="flex gap-0.5">
														<Button
															variant="ghost"
															size="icon-sm"
															aria-label={`Naikkan item ${i + 1}`}
															disabled={i === 0}
															onclick={() => {
																row.items = move(row.items, i, i - 1);
															}}
														>
															<ArrowUp aria-hidden="true" />
														</Button>
														<Button
															variant="ghost"
															size="icon-sm"
															aria-label={`Turunkan item ${i + 1}`}
															disabled={i === row.items.length - 1}
															onclick={() => {
																row.items = move(row.items, i, i + 1);
															}}
														>
															<ArrowDown aria-hidden="true" />
														</Button>
														{#if pickMode === 'custom'}
															<Button
																variant="ghost"
																size="icon-sm"
																aria-label={`Keluarkan item ${i + 1}`}
																onclick={() => row.items.splice(i, 1)}
															>
																<X aria-hidden="true" />
															</Button>
														{/if}
													</div>
												</li>
											{/each}
										</ol>
									{:else}
										<p class="p-4 text-sm text-muted-foreground">
											Belum ada item. {pickMode === 'package'
												? 'Pilih satu paket dari hasil pencarian.'
												: 'Centang item dari hasil pencarian.'}
										</p>
									{/if}
								</div>
							</div>
						</section>

						<section class="space-y-2 border-t pt-5">
							<h4 class="text-sm font-bold">3. Status publikasi</h4>
							<label class="flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5">
								<input
									type="checkbox"
									class="mt-0.5 size-4 shrink-0 accent-primary"
									bind:checked={row.is_published}
								/>
								<span class="text-sm">
									<strong>Terbitkan saat disimpan</strong>
									<span class="block text-xs text-muted-foreground">
										Siswa melihatnya setelah {parent === 'module' ? 'modul' : 'pelajaran'} terbit dan
										prasyaratnya terpenuhi. Jika tidak dicentang, latihan disimpan sebagai draf.
									</span>
								</span>
							</label>
						</section>
					</fieldset>
					{#if error}<p
							class="mx-5 mb-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive sm:mx-6"
							role="alert"
						>
							{error}
						</p>{/if}
					<div
						class="flex flex-wrap items-center justify-end gap-2 border-t bg-muted/25 px-5 py-4 sm:px-6"
					>
						{#if loadingPackage}<p class="mr-auto text-sm text-muted-foreground" role="status">
								Memuat isi paket…
							</p>{/if}
						<Button variant="ghost" disabled={saving || loadingPackage} onclick={closeEditor}>
							Batal
						</Button>
						<Button type="submit" disabled={saving || loadingPackage} isLoading={saving}>
							{row.is_published ? 'Simpan dan terbitkan' : 'Simpan draf latihan'}
						</Button>
					</div>
				</form>
			{:else}
				<Card.Content class="space-y-4 p-5 sm:p-6">
					{#if rows.length === 0}
						<div
							class="grid justify-items-center gap-3 rounded-xl border border-dashed bg-muted/20 p-6 text-center sm:p-8"
						>
							<ClipboardList class="size-6 text-primary-ink" aria-hidden="true" />
							<div>
								<h3 class="font-semibold">Belum ada latihan pendukung</h3>
								<p class="mt-1 max-w-md text-sm text-muted-foreground">
									Pilih jenis latihan, ambil konten dari katalog, lalu simpan sebagai draf atau
									terbitkan ke Jalur Belajar.
								</p>
							</div>
							<Button bind:ref={addButton} onclick={() => openEditor()}>
								<Plus aria-hidden="true" /> Tambah latihan
							</Button>
						</div>
					{:else}
						<p class="text-sm text-muted-foreground">
							{rows.length} latihan · {published.length} terbit · {rows.length - published.length} draf
							<span class="block text-xs">
								Seret atau gunakan panah untuk mengubah urutan di Jalur Belajar.
							</span>
						</p>
						<ol class="divide-y rounded-xl border" aria-busy={saving}>
							{#each rows as row, i (row.id ?? row)}
								<li
									class="flex flex-wrap items-center gap-2 px-3 py-2.5"
									class:bg-muted={drag === i}
									ondragover={(event) => event.preventDefault()}
									ondrop={(event) => {
										event.preventDefault();
										if (drag !== null) reorder(drag, i);
										drag = null;
									}}
								>
									<button
										type="button"
										tabindex="-1"
										aria-label={`Seret ${row.title} untuk mengubah urutan`}
										hidden={saving}
										draggable="true"
										class="cursor-grab text-muted-foreground"
										ondragstart={(event) => {
											drag = i;
											event.dataTransfer?.setData('text/plain', String(i));
										}}
										ondragend={() => (drag = null)}
									>
										<GripVertical class="size-4" aria-hidden="true" />
									</button>
									<div class="min-w-36 flex-1">
										<p class="text-sm font-semibold break-words">{i + 1}. {row.title}</p>
										<p class="text-xs text-muted-foreground">
											{names[row.activity_type]} · {row.items.length} item · {row.estimated_minutes} menit
										</p>
									</div>
									<Badge variant={row.is_published ? 'secondary' : 'outline'}>
										{row.is_published ? 'Terbit' : 'Draf'}
									</Badge>
									<div class="flex flex-wrap gap-1">
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label={`Naikkan ${row.title}`}
											disabled={saving || i === 0}
											onclick={() => reorder(i, i - 1)}
										>
											<ArrowUp aria-hidden="true" />
										</Button>
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label={`Turunkan ${row.title}`}
											disabled={saving || i === rows.length - 1}
											onclick={() => reorder(i, i + 1)}
										>
											<ArrowDown aria-hidden="true" />
										</Button>
										<Button
											variant="outline"
											size="sm"
											aria-label={`Edit ${row.title}`}
											disabled={saving}
											onclick={() => openEditor(i)}
										>
											<Pencil aria-hidden="true" /> Edit
										</Button>
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label={`Arsipkan ${row.title}`}
											disabled={saving}
											onclick={() => archive(i)}
										>
											<Trash2 aria-hidden="true" />
										</Button>
									</div>
								</li>
							{/each}
						</ol>
					{/if}
					{#if notice}<p
							class="flex items-center gap-2 text-sm font-medium text-primary-ink"
							role="status"
						>
							<Check class="size-4" aria-hidden="true" />{notice}
						</p>{/if}
					{#if error}<p
							class="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
							role="alert"
						>
							{error}
						</p>{/if}
					{#if preview}
						<div class="space-y-2 rounded-xl border bg-muted/30 p-4">
							<p class="text-sm font-semibold">Urutan di Jalur Belajar</p>
							{#if published.length}
								<ol class="list-decimal space-y-1 pl-5 text-sm">
									{#each published as row (row.id ?? row)}<li>
											{row.title}
											<span class="text-muted-foreground">· {row.estimated_minutes} menit</span>
										</li>{/each}
								</ol>
							{:else}<p class="text-sm text-muted-foreground">
									Belum ada latihan terbit. Draf tidak ditampilkan kepada siswa.
								</p>{/if}
						</div>
					{/if}
					<div class="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
						{#if rows.length}
							<Button
								variant="ghost"
								size="sm"
								aria-expanded={preview}
								onclick={() => (preview = !preview)}
							>
								<Eye aria-hidden="true" />
								{preview ? 'Tutup pratinjau' : 'Pratinjau jalur'}
							</Button>
						{:else}
							<p class="flex items-center gap-1.5 text-xs text-muted-foreground">
								<CircleHelp class="size-4" aria-hidden="true" /> Latihan tidak wajib untuk menyelesaikan
								kursus.
							</p>
						{/if}
						<Button
							variant="link"
							size="sm"
							class="h-auto px-0 text-left whitespace-normal"
							onclick={() => goto(resolve('/admin/learning-content'))}
						>
							<LibraryBig aria-hidden="true" /> Lihat pemetaan kurikulum <ArrowRight
								aria-hidden="true"
							/>
						</Button>
					</div>
				</Card.Content>
			{/if}
		{/if}
	</Card.Root>
{/if}
