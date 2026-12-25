<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { toast } from 'svelte-sonner';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import AIGenerationDialog from '$lib/components/ai-generation-dialog.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import * as Select from '$lib/components/ui/select';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import {
	suggestJlptPackage,
	type JlptPackageSuggestion,
	createJlptAdminPackageUseCase,
	publishJlptAdminPackageUseCase,
	updateJlptAdminPackageUseCase
} from '$dependencies/jlpt.dependency';
	import {
		JLPT_FALLBACK_BLUEPRINTS,
		JLPT_LEVELS,
		JLPT_SECTION_META,
		getMondaiMeta,
		getSessionAllowedSections,
		type JlptAdminPackageDetail,
		type JlptAdminPackageQuestionItem,
		type JlptAdminPackageSession,
		type JlptAdminQuestionSummary,
		type JlptSection,
		type JlptLevel
	} from '../../domain/entities/jlpt.entity';
	import {
		ArrowDown,
		ArrowLeft,
		ArrowUp,
		CircleCheck as CheckCircle2,
		Clock,
		Globe,
		Plus,
		Save,
		Trash as Trash2
	} from '@lucide/svelte';

	interface Props {
		detail: JlptAdminPackageDetail | null;
		availableQuestions: JlptAdminQuestionSummary[];
	}

	let { detail, availableQuestions }: Props = $props();
	const levelOptions = JLPT_LEVELS.map((value) => ({ value, label: value }));

	let currentPkg = $state<JlptAdminPackageDetail | null>(null);
	let level = $state<JlptLevel>('N5');
	let code = $state('');
	let title = $state('');
	let description = $state('');
	let orderIndex = $state(1);
	let isFreeTeaser = $state(false);
	let sessions = $state<JlptAdminPackageSession[]>([]);
	let activeSessionIndex = $state(0);
	let poolQuestions = $state<JlptAdminQuestionSummary[]>([]);
	let poolSearch = $state('');

	let saving = $state(false);
	let publishing = $state(false);
	let suggestionNeedsSave = $state(false);
	let perMondai = $state(1);
	let shortages = $state<JlptPackageSuggestion['shortages']>([]);

	interface SuggestedQuestion {
		session: JlptAdminPackageSession['session_code'];
		question: JlptAdminPackageQuestionItem;
	}

	function updateShortages(result: JlptPackageSuggestion, selected: SuggestedQuestion[]) {
		const changes = new Map<string, JlptPackageSuggestion['shortages'][number]>();
		for (const shortage of result.shortages) {
			changes.set(`${shortage.session_code}:${shortage.mondai_type}`, { ...shortage });
		}
		const chosen = new Set(selected.map(({ question }) => question.question_id));
		for (const session of result.sessions) {
			for (const question of session.questions) {
				if (chosen.has(question.question_id)) continue;
				const key = `${session.session_code}:${question.mondai_type}`;
				const existing = changes.get(key);
				changes.set(key, {
					session_code: session.session_code,
					section: question.section as JlptSection,
					mondai_type: question.mondai_type,
					missing: (existing?.missing ?? 0) + 1
				});
			}
		}
		shortages = [...changes.values()];
	}

	let initializedKey = $state<string | null | undefined>(undefined);
	$effect(() => {
		const key = detail?.id ?? null;
		if (initializedKey === key) return;
		initializedKey = key;
		poolQuestions = [...availableQuestions];
		if (detail) {
			currentPkg = detail;
			level = detail.level;
			code = detail.code;
			title = detail.title;
			description = detail.description ?? '';
			orderIndex = detail.order_index;
			isFreeTeaser = detail.is_free_teaser;
			sessions = detail.sessions.map((s) => ({
				...s,
				questions: [...s.questions].sort((a, b) => a.order_index - b.order_index)
			}));
		}
	});

	const activeSession = $derived(sessions[activeSessionIndex] ?? null);
	const activeAllowedSections = $derived(
		activeSession ? getSessionAllowedSections(level, activeSession.session_code) : []
	);
	const assignedQuestionIds = $derived(
		new Set(sessions.flatMap((s) => s.questions.map((q) => q.question_id)))
	);
	const filteredPool = $derived(
		poolQuestions.filter((q) => {
			if (assignedQuestionIds.has(q.id)) return false;
			if (activeAllowedSections.length > 0 && !activeAllowedSections.includes(q.section)) {
				return false;
			}
			if (poolSearch.trim()) {
				const term = poolSearch.trim().toLowerCase();
				return (
					q.prompt_text.toLowerCase().includes(term) || q.mondai_type.toLowerCase().includes(term)
				);
			}
			return true;
		})
	);

	const previewBlueprint = $derived(JLPT_FALLBACK_BLUEPRINTS[level]);

	async function handleCreatePackage(event: Event) {
		event.preventDefault();
		if (!code.trim() || !title.trim()) {
			toast.error('Kode dan judul paket wajib diisi.');
			return;
		}
		saving = true;
		try {
			const created = await createJlptAdminPackageUseCase.exec({
				level,
				code: code.trim(),
				title: title.trim(),
				description: description.trim(),
				order_index: Number(orderIndex) || 0,
				is_free_teaser: isFreeTeaser
			});
			toast.success('Paket mock berhasil dibuat. Silakan masukkan soal per sesi.');
			await goto(resolve(`/admin/jlpt/packages/${created.id}` as Pathname), { replaceState: true });
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal membuat paket mock.');
		} finally {
			saving = false;
		}
	}

	function addQuestionToActiveSession(q: JlptAdminQuestionSummary) {
		if (!activeSession) return;
		const item: JlptAdminPackageQuestionItem = {
			question_id: q.id,
			order_index: activeSession.questions.length,
			points_weight: q.points_weight || 1,
			section: q.section,
			mondai_type: q.mondai_type,
			prompt_text: q.prompt_text,
			stimulus_group_id: q.stimulus_group_id,
			stimulus_group_title: q.stimulus_group_title,
			has_audio: q.has_audio
		};
		sessions = sessions.map((s, idx) =>
			idx === activeSessionIndex ? { ...s, questions: [...s.questions, item] } : s
		);
	}

	function removeQuestionFromSession(sessionIdx: number, questionId: string) {
		sessions = sessions.map((s, idx) => {
			if (idx !== sessionIdx) return s;
			const remaining = s.questions
				.filter((q) => q.question_id !== questionId)
				.map((q, i) => ({ ...q, order_index: i }));
			return { ...s, questions: remaining };
		});
	}

	function moveQuestion(sessionIdx: number, questionIdx: number, delta: -1 | 1) {
		sessions = sessions.map((s, idx) => {
			if (idx !== sessionIdx) return s;
			const target = questionIdx + delta;
			if (target < 0 || target >= s.questions.length) return s;
			const copy = [...s.questions];
			const [moved] = copy.splice(questionIdx, 1);
			copy.splice(target, 0, moved);
			return {
				...s,
				questions: copy.map((q, i) => ({ ...q, order_index: i }))
			};
		});
	}

	async function handleUpdatePackage(event: Event) {
		event.preventDefault();
		if (!currentPkg) return;
		saving = true;
		try {
			const updated = await updateJlptAdminPackageUseCase.exec(currentPkg.id, {
				title: title.trim(),
				description: description.trim(),
				order_index: Number(orderIndex) || 0,
				is_free_teaser: isFreeTeaser,
				version: currentPkg.version,
				sessions: sessions.map((s) => ({
					session_code: s.session_code,
					questions: s.questions.map((q, i) => ({
						question_id: q.question_id,
						order_index: i,
						points_weight: Number(q.points_weight) || 1
					}))
				}))
			});
			currentPkg = updated;
			sessions = updated.sessions.map((s) => ({
				...s,
				questions: [...s.questions].sort((a, b) => a.order_index - b.order_index)
			}));
			suggestionNeedsSave = false;
			toast.success('Paket mock dan susunan soal berhasil disimpan.');
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal menyimpan paket mock.');
		} finally {
			saving = false;
		}
	}

	async function handleTogglePublish() {
		if (!currentPkg || suggestionNeedsSave) return;
		publishing = true;
		try {
			const updated = await publishJlptAdminPackageUseCase.exec(
				currentPkg.id,
				!currentPkg.is_published
			);
			currentPkg = updated;
			toast.success(
				updated.is_published
					? 'Paket mock JLPT berhasil diterbitkan.'
					: 'Paket mock JLPT dikembalikan ke draf.'
			);
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal mengubah status terbit paket.');
		} finally {
			publishing = false;
		}
	}
</script>

<div class="space-y-6">
	<ManagementPageHeader
		title={currentPkg ? `Susun Paket: ${currentPkg.title}` : 'Buat Paket Mock JLPT'}
		description="Sesi berwaktu dikunci otomatis mengikuti blueprint resmi JLPT per level."
		class="items-start gap-3"
	>
		{#snippet actions()}
			<Button variant="outline" href={resolve('/admin/jlpt/packages')}>
				<ArrowLeft class="mr-1.5 size-4" />
				Daftar Paket
			</Button>
			{#if currentPkg}
				{#if !currentPkg.is_published}
					<AIGenerationDialog
						title="Susun paket dari bank soal"
						triggerLabel="Susun dari Bank Soal"
						description="Pratinjau mengambil soal mock aktif yang belum dipakai dan mengisi cakupan tipe mondai sesuai blueprint."
						disabled={saving || publishing}
						makeRequest={() => ({
							id: currentPkg?.id ?? '',
							perMondai,
							sessions: $state.snapshot(sessions)
						})}
						generate={async (request, signal) => {
							const data = await suggestJlptPackage(
								request.id,
								request.perMondai,
								request.sessions,
								signal
							);
							const count = data.sessions.reduce(
								(total, session) => total + session.questions.length,
								0
							);
							return {
								data,
								meta: { requested_count: count, generated_count: count, valid_count: count }
							};
						}}
						items={(result): SuggestedQuestion[] =>
							result.sessions.flatMap((session) =>
								session.questions.map((question) => ({ session: session.session_code, question }))
							)}
						apply={(result, selected) => {
							const additions = selected.filter(
								({ question }) => !assignedQuestionIds.has(question.question_id)
							);
							sessions = sessions.map((session) => ({
								...session,
								questions: [
									...session.questions,
									...additions
										.filter((item) => item.session === session.session_code)
										.map(({ question }) => question)
								].map((question, order_index) => ({ ...question, order_index }))
							}));
							updateShortages(result, additions);
							suggestionNeedsSave ||= additions.length > 0;
						}}
						canApply={() => true}
					>
						{#snippet fields()}
							<label class="grid gap-1">
								Target soal per tipe mondai <Input
									type="number"
									min={1}
									max={5}
									required
									bind:value={perMondai}
								/>
							</label>
						{/snippet}
						{#snippet preview(result: JlptPackageSuggestion)}
							{#if result.shortages.length}
								<p>
									Bank soal belum cukup untuk {result.shortages.length} tipe mondai. Daftar kekurangan
									dapat dibuka dari editor paket.
								</p>
							{:else if !result.sessions.some((session) => session.questions.length)}
								<p>Paket sudah memenuhi target yang dipilih.</p>
							{/if}
						{/snippet}
						{#snippet itemPreview(item: SuggestedQuestion)}
							<p>
								{sessions.find((session) => session.session_code === item.session)?.title} · {getMondaiMeta(
									item.question.mondai_type
								).label}
							</p>
							<p lang="ja">{item.question.prompt_text}</p>
						{/snippet}
					</AIGenerationDialog>
				{/if}
				<Button
					variant={currentPkg.is_published ? 'secondary' : 'default'}
					disabled={publishing || saving || suggestionNeedsSave}
					onclick={() => void handleTogglePublish()}
				>
					<Globe class="mr-1.5 size-4" />
					{publishing
						? 'Memproses...'
						: currentPkg.is_published
							? 'Tarik ke Draf'
							: 'Terbitkan Paket'}
				</Button>
			{/if}
		{/snippet}
	</ManagementPageHeader>
	{#if suggestionNeedsSave}<p role="status">Simpan susunan soal sebelum menerbitkan paket.</p>{/if}
	{#if shortages.length}
		<section class="grid gap-2 rounded-lg border p-4">
			<h2 class="font-semibold">Cakupan paket yang belum terpenuhi</h2>
			{#each shortages as shortage (`${shortage.session_code}:${shortage.mondai_type}`)}
				<div class="flex flex-wrap items-center justify-between gap-2">
					<p>{getMondaiMeta(shortage.mondai_type).label} · kurang {shortage.missing} soal</p>
					<Button
						variant="secondary"
						size="sm"
						target="_blank"
						rel="noopener"
						href={`${resolve('/(protected)/admin/jlpt/questions/[id]', { id: 'new' })}?level=${level}&section=${shortage.section}&mondai=${shortage.mondai_type}&ai=1&count=${shortage.missing}`}
					>
						Buka Editor AI
					</Button>
				</div>
			{/each}
		</section>
	{/if}

	{#if !currentPkg}
		<form class="space-y-6" onsubmit={handleCreatePackage}>
			<Card.Root>
				<Card.Header>
					<Card.Title>Informasi Paket Baru</Card.Title>
				</Card.Header>
				<Card.Content class="space-y-4">
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<div>
							<Label for="pkg-level">Level JLPT</Label>
							<Select.Root
								type="single"
								items={levelOptions}
								value={level}
								onValueChange={(value) => {
									const selectedLevel = JLPT_LEVELS.find((option) => option === value);
									if (selectedLevel) level = selectedLevel;
								}}
							>
								<Select.Trigger id="pkg-level" class="mt-1 h-9 w-full">
									<Select.Value />
								</Select.Trigger>
								<Select.Content>
									{#each levelOptions as { value, label } (value)}
										<Select.Item {value} {label}>{label}</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						</div>
						<div>
							<Label for="pkg-code">Kode Paket (Unik)</Label>
							<Input id="pkg-code" bind:value={code} placeholder="n5-mock-2" class="mt-1" />
						</div>
						<div>
							<Label for="pkg-order">Urutan</Label>
							<Input id="pkg-order" type="number" min={0} bind:value={orderIndex} class="mt-1" />
						</div>
					</div>

					<div>
						<Label for="pkg-title">Judul Paket</Label>
						<Input
							id="pkg-title"
							bind:value={title}
							placeholder="Paket Simulasi JLPT N5 #2"
							class="mt-1"
						/>
					</div>

					<div>
						<Label for="pkg-desc">Deskripsi</Label>
						<Textarea id="pkg-desc" bind:value={description} rows={3} class="mt-1" />
					</div>

					<label class="inline-flex items-center gap-2 text-sm font-medium">
						<input type="checkbox" bind:checked={isFreeTeaser} class="size-4 accent-primary" />
						Jadikan Paket Gratis (Teaser — dapat diakses tanpa membeli level)
					</label>

					<div class="rounded-xl border border-border bg-muted/30 p-4">
						<p class="mb-2 text-xs font-semibold text-muted-foreground uppercase">
							Blueprint Sesi Berwaktu Otomatis ({level})
						</p>
						<div class="flex flex-wrap gap-2">
							{#each previewBlueprint.timed_sessions as ts (ts.session_code)}
								<Badge variant="outline" class="gap-1.5 py-1">
									<Clock class="size-3" />
									{ts.title} — {ts.duration_minutes} menit
								</Badge>
							{/each}
						</div>
					</div>

					<div class="flex justify-end">
						<Button type="submit" disabled={saving}>
							<Save class="mr-1.5 size-4" />
							{saving ? 'Membuat...' : 'Buat Paket & Susun Soal'}
						</Button>
					</div>
				</Card.Content>
			</Card.Root>
		</form>
	{:else}
		<form class="space-y-6" onsubmit={handleUpdatePackage}>
			<Card.Root>
				<Card.Header class="flex flex-row items-center justify-between">
					<div class="flex items-center gap-2">
						<Card.Title>Metadata Paket</Card.Title>
						<Badge variant="outline">{currentPkg.level}</Badge>
						<Badge variant={currentPkg.is_published ? 'default' : 'secondary'}>
							{currentPkg.is_published ? 'Terbit' : 'Draf'}
						</Badge>
					</div>
					<Button type="submit" disabled={saving}>
						<Save class="mr-1.5 size-4" />
						{saving ? 'Menyimpan...' : 'Simpan Perubahan'}
					</Button>
				</Card.Header>
				<Card.Content class="space-y-4">
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<div>
							<Label>Kode Paket</Label>
							<Input value={code} disabled class="mt-1 opacity-70" />
						</div>
						<div>
							<Label>Judul Paket</Label>
							<Input bind:value={title} class="mt-1" />
						</div>
						<div>
							<Label>Urutan</Label>
							<Input type="number" min={0} bind:value={orderIndex} class="mt-1" />
						</div>
					</div>
					<div>
						<Label>Deskripsi</Label>
						<Textarea bind:value={description} rows={2} class="mt-1" />
					</div>
					<label class="inline-flex items-center gap-2 text-sm font-medium">
						<input type="checkbox" bind:checked={isFreeTeaser} class="size-4 accent-primary" />
						Paket Gratis (Teaser)
					</label>
				</Card.Content>
			</Card.Root>

			<!-- Timed Sessions Tabs -->
			<div class="flex flex-wrap gap-2">
				{#each sessions as sess, idx (sess.id)}
					<Button
						type="button"
						variant={activeSessionIndex === idx ? 'default' : 'outline'}
						class="gap-2"
						onclick={() => (activeSessionIndex = idx)}
					>
						<span>Sesi {idx + 1}: {sess.title}</span>
						<Badge variant="secondary" class="text-[11px]">
							{sess.questions.length} soal · {sess.duration_minutes}m
						</Badge>
					</Button>
				{/each}
			</div>

			{#if activeSession}
				<div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
					<!-- Assigned questions in active session -->
					<Card.Root class="lg:col-span-7">
						<Card.Header>
							<Card.Title class="text-base">
								Soal dalam Sesi: {activeSession.title} ({activeSession.duration_minutes} menit)
							</Card.Title>
							<p class="text-xs text-muted-foreground">
								Bagian yang diizinkan: {activeAllowedSections
									.map((s) => JLPT_SECTION_META[s].label)
									.join(', ')}
							</p>
						</Card.Header>
						<Card.Content class="space-y-2.5">
							{#if activeSession.questions.length === 0}
								<div
									class="rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground"
								>
									Belum ada soal di sesi ini. Pilih soal dari panel Bank Soal di sebelah kanan.
								</div>
							{:else}
								{#each activeSession.questions as item, qIdx (item.question_id)}
									{@const mondai = getMondaiMeta(item.mondai_type)}
									<div
										class="flex items-start justify-between gap-3 rounded-lg border border-border bg-card p-3"
									>
										<div class="min-w-0 flex-1 space-y-1">
											<div class="flex flex-wrap items-center gap-1.5">
												<Badge variant="outline" class="text-[10px]">#{qIdx + 1}</Badge>
												<Badge variant="secondary" class="text-[10px]">{mondai.label}</Badge>
												{#if item.stimulus_group_title}
													<Badge variant="outline" class="text-[10px]">
														Stimulus: {item.stimulus_group_title}
													</Badge>
												{/if}
											</div>
											<p class="line-clamp-2 text-xs text-foreground">{item.prompt_text}</p>
										</div>

										<div class="flex shrink-0 items-center gap-1.5">
											<div class="w-16">
												<Label class="sr-only">Bobot Poin</Label>
												<Input
													type="number"
													min={0.5}
													max={20}
													step={0.5}
													bind:value={item.points_weight}
													class="h-7 px-2 text-xs"
													title="Bobot poin"
												/>
											</div>
											<Button
												type="button"
												size="icon"
												variant="ghost"
												class="size-7"
												disabled={qIdx === 0}
												onclick={() => moveQuestion(activeSessionIndex, qIdx, -1)}
											>
												<ArrowUp class="size-3.5" />
											</Button>
											<Button
												type="button"
												size="icon"
												variant="ghost"
												class="size-7"
												disabled={qIdx === activeSession.questions.length - 1}
												onclick={() => moveQuestion(activeSessionIndex, qIdx, 1)}
											>
												<ArrowDown class="size-3.5" />
											</Button>
											<Button
												type="button"
												size="icon"
												variant="ghost"
												class="size-7 text-destructive hover:text-destructive"
												onclick={() =>
													removeQuestionFromSession(activeSessionIndex, item.question_id)}
											>
												<Trash2 class="size-3.5" />
											</Button>
										</div>
									</div>
								{/each}
							{/if}
						</Card.Content>
					</Card.Root>

					<!-- Available unassigned mock questions picker -->
					<Card.Root class="lg:col-span-5">
						<Card.Header>
							<Card.Title class="text-base">Bank Soal Mock Tersedia ({level})</Card.Title>
							<p class="text-xs text-muted-foreground">
								Hanya soal `mock` level {level} yang belum terpasang di paket lain.
							</p>
						</Card.Header>
						<Card.Content class="space-y-3">
							<Input
								bind:value={poolSearch}
								placeholder="Cari soal tersedia..."
								class="h-8 text-xs"
							/>

							{#if filteredPool.length === 0}
								<div
									class="rounded-lg border border-dashed border-border bg-muted/20 p-5 text-center text-xs text-muted-foreground"
								>
									Tidak ada soal mock tersisa yang cocok untuk sesi ini.
									<div class="mt-2">
										<Button size="sm" variant="outline" href={resolve('/admin/jlpt/questions/new')}>
											<Plus class="mr-1 size-3.5" />
											Buat Soal Baru
										</Button>
									</div>
								</div>
							{:else}
								<div class="max-h-120 space-y-2 overflow-y-auto pr-1">
									{#each filteredPool as q (q.id)}
										{@const mondai = getMondaiMeta(q.mondai_type)}
										<div
											class="flex items-start justify-between gap-2 rounded-lg border border-border bg-background p-2.5"
										>
											<div class="min-w-0 flex-1 space-y-1">
												<div class="flex flex-wrap items-center gap-1">
													<Badge variant="secondary" class="text-[10px]">{mondai.label}</Badge>
													<span class="text-[10px] text-muted-foreground">
														Bobot {q.points_weight}
													</span>
												</div>
												<p class="line-clamp-2 text-xs text-foreground">{q.prompt_text}</p>
											</div>
											<Button
												type="button"
												size="sm"
												variant="outline"
												class="h-7 shrink-0 px-2 text-xs"
												onclick={() => addQuestionToActiveSession(q)}
											>
												<Plus class="mr-1 size-3" />
												Tambah
											</Button>
										</div>
									{/each}
								</div>
							{/if}
						</Card.Content>
					</Card.Root>
				</div>
			{/if}

			<div
				class="flex items-center justify-between rounded-xl border border-border bg-muted/20 p-4"
			>
				<div class="flex items-center gap-2 text-xs text-muted-foreground">
					<CheckCircle2 class="size-4 text-emerald-600" />
					<span>Simpan perubahan sebelum menerbitkan paket.</span>
				</div>
				<Button type="submit" disabled={saving}>
					<Save class="mr-1.5 size-4" />
					{saving ? 'Menyimpan...' : 'Simpan Paket'}
				</Button>
			</div>
		</form>
	{/if}
</div>
