<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import { toast } from 'svelte-sonner';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import AIGenerationDialog from '$lib/components/ai-generation-dialog.svelte';
	import AISourceFile from '$lib/components/ai-source-file.svelte';
	import { aiDifficulty } from '$lib/http/ai-generation';
	import { sanitizeHtml } from '$lib/utils/sanitize-html';
	import ManagementAsyncSelect, {
		type AsyncSelectOption
	} from '$lib/components/management-async-select.svelte';
	import ListeningAdminVoiceSelect from '$features/listening/presentation/components/listening-admin-voice-select.svelte';
	import { createListeningVoiceSearch } from '$features/listening/presentation/models/listening-voice-search';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import * as Select from '$lib/components/ui/select';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import {
	generateJlpt,
	type JlptGenerationDraft,
	type JlptGenerationRequest,
	createJlptAdminQuestionUseCase,
	getJlptAdminQuestionUseCase,
	listJlptAdminStimulusGroupsUseCase,
	listJlptAdminVoicesUseCase,
	renderJlptAdminQuestionAudioUseCase,
	updateJlptAdminQuestionUseCase,
	uploadJlptAdminMediaUseCase
} from '$dependencies/jlpt.dependency';
	import {
		JLPT_DEFAULT_AUDIO_PAUSE_SEC,
		JLPT_LEVELS,
		JLPT_MAX_IMAGE_BYTES,
		JLPT_QUESTION_LEVELS,
		JLPT_SECTION_META,
		JLPT_SECTIONS,
		JlptApiError,
		getAllowedMondaiTypes,
		getMondaiMeta,
		type JlptAdminOption,
		type JlptAdminQuestionDetail,
		type JlptMondaiType,
		type JlptNarabekaeSlots,
		type JlptQuestionLevel,
		type JlptQuestionUsage,
		type JlptScriptTurn,
		type JlptSection
	} from '../../domain/entities/jlpt.entity';
	import {
		createDefaultNarabekaeSlots,
		ensureValidMondaiForLevelSection,
		normalizeAudioPauseSec,
		normalizeOptionsForMondai,
		sanitizeScriptTurns,
		toOptionInputs
	} from '../models/jlpt-admin.model';
	import JlptNarabekaeDisplay from '../components/jlpt-narabekae-display.svelte';
	import JlptTtsScriptEditor from '../components/jlpt-tts-script-editor.svelte';
	import { ArrowLeft, Save, Upload, X } from '@lucide/svelte';

	interface Props {
		detail: JlptAdminQuestionDetail | null;
		stimulusTitle: string | null;
	}

	let { detail, stimulusTitle }: Props = $props();
	const searchVoices = createListeningVoiceSearch(() => listJlptAdminVoicesUseCase.exec());
	const aiDifficultyOptions = [...aiDifficulty];
	const sectionOptions = JLPT_SECTIONS.map((value) => ({
		value,
		label: JLPT_SECTION_META[value].label
	}));
	const usageOptions = [
		{ value: 'mock', label: 'Mock Test (Eksklusif 1 Paket)' },
		{ value: 'placement', label: 'Placement Test' }
	] satisfies { value: JlptQuestionUsage; label: string }[];
	const starSlotOptions = [
		{ value: '0', label: 'Slot 1 (★ _ _ _)' },
		{ value: '1', label: 'Slot 2 (_ ★ _ _)' },
		{ value: '2', label: 'Slot 3 (_ _ ★ _)' },
		{ value: '3', label: 'Slot 4 (_ _ _ ★)' }
	];

	let currentId = $state<string | null>(null);
	let version = $state(1);
	let level = $state<JlptQuestionLevel>('N5');
	let section = $state<JlptSection>('moji_goi');
	let mondaiType = $state<JlptMondaiType>('kanji_yomi');
	let usage = $state<JlptQuestionUsage>('mock');
	let stimulusGroup = $state<AsyncSelectOption | null>(null);
	let stimulusScope = '';
	let promptText = $state('');
	let promptHtml = $state('');
	let narabekaeSlots = $state<JlptNarabekaeSlots>(createDefaultNarabekaeSlots());
	let options = $state<JlptAdminOption[]>(normalizeOptionsForMondai('kanji_yomi'));
	let correctIndex = $state(0);
	let explanationHtml = $state('');
	let pointsWeight = $state(1);
	let audioMediaId = $state<string | null>(null);
	let audioUrl = $state('');
	let audioScript = $state<JlptScriptTurn[]>([]);
	let audioPauseSec = $state(JLPT_DEFAULT_AUDIO_PAUSE_SEC);
	let imageMediaId = $state<string | null>(null);
	let imageUrl = $state('');
	let grammarPointId = $state('');
	let kanjiId = $state('');
	let kotobaId = $state('');
	let isActive = $state(true);

	let saving = $state(false);
	let renderingAudio = $state(false);
	let uploadingImage = $state(false);
	let fieldErrors = $state<Record<string, string>>({});
	let aiTopic = $state('');
	let aiSource = $state('');
	let aiDifficultyValue = $state('mixed');
	let aiCount = $state(3);
	let aiDraftNeedsSave = $state(false);
	let difficultyReview = $state('');

	function generationRequest(): JlptGenerationRequest {
		return {
			level,
			section,
			mondai_type: mondaiType,
			usage,
			topic: aiTopic.trim(),
			source: aiSource.trim(),
			difficulty: aiDifficultyValue,
			count: aiCount,
			stimulus_group_id: stimulusGroup?.value
		};
	}

	function candidateKey({ question }: JlptGenerationDraft) {
		return [
			question.prompt_text,
			question.prompt_html,
			...question.audio_script.map((turn) => turn.text),
			...question.options.map((option) => option.label || option.script_text)
		].join('\n');
	}

	function applyQuestion(candidate: JlptGenerationDraft, request: JlptGenerationRequest) {
		if (
			level !== request.level ||
			section !== request.section ||
			mondaiType !== request.mondai_type ||
			usage !== request.usage ||
			stimulusGroup?.value !== request.stimulus_group_id
		) {
			throw new Error('Klasifikasi atau stimulus telah berubah. Buat ulang kandidat.');
		}
		const question = candidate.question;
		promptText = question.prompt_text;
		promptHtml = question.prompt_html;
		narabekaeSlots = question.narabekae_slots ?? createDefaultNarabekaeSlots();
		options = normalizeOptionsForMondai(
			mondaiType,
			question.options.map((option, index) => ({ ...option, index }))
		);
		correctIndex = question.correct_index;
		explanationHtml = question.explanation_html;
		audioScript = question.audio_script;
		audioMediaId = null;
		audioUrl = '';
		imageMediaId = null;
		imageUrl = '';
		isActive = false;
		difficultyReview = `${aiDifficulty.find((option) => option.value === candidate.difficulty)?.label}: ${candidate.difficulty_rationale}`;
		aiDraftNeedsSave = true;
	}

	let initializedFromId = $state<string | null | undefined>(undefined);
	$effect(() => {
		const targetKey = detail?.id ?? null;
		if (initializedFromId === targetKey) return;
		initializedFromId = targetKey;
		if (detail) {
			currentId = detail.id;
			version = detail.version;
			level = detail.level;
			section = detail.section;
			mondaiType = detail.mondai_type;
			usage = detail.usage;
			stimulusGroup = detail.stimulus_group_id
				? { value: detail.stimulus_group_id, label: stimulusTitle || detail.stimulus_group_id }
				: null;
			stimulusScope = `${detail.level}:${detail.section}`;
			promptText = detail.prompt_text;
			promptHtml = detail.prompt_html ?? '';
			narabekaeSlots = detail.narabekae_slots
				? { ...detail.narabekae_slots }
				: createDefaultNarabekaeSlots();
			options = normalizeOptionsForMondai(detail.mondai_type, detail.options);
			correctIndex = detail.correct_index;
			explanationHtml = detail.explanation_html ?? '';
			pointsWeight = detail.points_weight ?? 1;
			audioMediaId = detail.audio_media_id ?? null;
			audioUrl = detail.audio_url ?? '';
			audioScript = Array.isArray(detail.audio_script)
				? detail.audio_script.map((t) => ({ ...t }))
				: [];
			audioPauseSec = normalizeAudioPauseSec(detail.audio_pause_sec);
			imageMediaId = detail.image_media_id ?? null;
			imageUrl = detail.image_url ?? '';
			grammarPointId = detail.grammar_point_id ?? '';
			kanjiId = detail.kanji_id ?? '';
			kotobaId = detail.kotoba_id ?? '';
			isActive = detail.is_active;
		} else {
			const query = page.url.searchParams;
			const targetLevel = query.get('level');
			const targetSection = query.get('section');
			const targetMondai = query.get('mondai');
			const targetCount = Number(query.get('count'));
			if (Number.isInteger(targetCount) && targetCount >= 1 && targetCount <= 5) aiCount = targetCount;
			usage = query.get('usage') === 'placement' ? 'placement' : 'mock';
			if (
				JLPT_QUESTION_LEVELS.some((value) => value === targetLevel) &&
				(targetLevel !== 'KANA' || usage === 'placement')
			) {
				level = targetLevel as JlptQuestionLevel;
			}
			if (JLPT_SECTIONS.some((value) => value === targetSection))
				section = targetSection as JlptSection;
			if (level === 'KANA') section = 'moji_goi';
			const allowed = getAllowedMondaiTypes(level, section);
			mondaiType =
				allowed.find((type) => type.value === targetMondai)?.value ??
				allowed[0]?.value ??
				mondaiType;
			options = normalizeOptionsForMondai(mondaiType);
		}
	});

	const mondaiOptions = $derived(
		getAllowedMondaiTypes(level, section).map(({ value, label, japaneseLabel }) => ({
			value,
			label: `${label} (${japaneseLabel})`
		}))
	);
	const isChoukai = $derived(section === 'choukai');
	const isSokuji = $derived(mondaiType === 'sokuji_outou');
	const isNarabekae = $derived(mondaiType === 'narabekae');
	const isAssignedToPackage = $derived(Boolean(detail?.assigned_package_id));

	const levelOptions = $derived(
		(usage === 'placement' ? JLPT_QUESTION_LEVELS : JLPT_LEVELS).map((value) => ({
			value,
			label: value === 'KANA' ? 'Kana (Placement)' : value
		}))
	);

	function handleLevelOrSectionChange() {
		if (level === 'KANA') {
			usage = 'placement';
			section = 'moji_goi';
		}
		const nextMondai = ensureValidMondaiForLevelSection(level, section, mondaiType);
		if (nextMondai !== mondaiType) {
			mondaiType = nextMondai;
			handleMondaiChange(nextMondai);
		}
		if (stimulusScope !== `${level}:${section}`) stimulusGroup = null;
	}

	async function searchStimulusGroups(search: string) {
		if (level === 'KANA') return [];
		const { items } = await listJlptAdminStimulusGroupsUseCase.exec({
			search,
			level,
			section,
			page: 1,
			limit: 20
		});
		return items.map(({ id, title }) => ({ value: id, label: title }));
	}

	function handleMondaiChange(nextMondai: JlptMondaiType) {
		options = normalizeOptionsForMondai(nextMondai, options);
		if (correctIndex >= options.length) {
			correctIndex = 0;
		}
	}

	async function handleQuestionImageUpload(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		if (file.size > JLPT_MAX_IMAGE_BYTES) {
			toast.error('Ukuran gambar melebihi 2 MB.');
			input.value = '';
			return;
		}
		uploadingImage = true;
		try {
			const media = await uploadJlptAdminMediaUseCase.exec(file, 'image');
			imageMediaId = media.id;
			imageUrl = media.url;
			toast.success('Gambar soal berhasil diunggah.');
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal mengunggah gambar.');
		} finally {
			uploadingImage = false;
			input.value = '';
		}
	}

	async function handleOptionImageUpload(optIndex: number, event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		if (file.size > JLPT_MAX_IMAGE_BYTES) {
			toast.error('Ukuran gambar opsi melebihi 2 MB.');
			input.value = '';
			return;
		}
		try {
			const media = await uploadJlptAdminMediaUseCase.exec(file, 'image');
			options = options.map((opt, idx) =>
				idx === optIndex ? { ...opt, image_media_id: media.id, image_url: media.url } : opt
			);
			toast.success(`Gambar opsi ${optIndex + 1} berhasil diunggah.`);
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal mengunggah gambar opsi.');
		} finally {
			input.value = '';
		}
	}

	async function handleSave(event: Event) {
		event.preventDefault();
		fieldErrors = {};
		if (!promptText.trim()) {
			fieldErrors = { prompt_text: 'Teks soal wajib diisi.' };
			return;
		}

		saving = true;
		try {
			const payload = {
				level,
				section,
				mondai_type: mondaiType,
				usage,
				stimulus_group_id: stimulusGroup?.value ?? null,
				prompt_text: promptText.trim(),
				prompt_html: promptHtml.trim(),
				narabekae_slots: isNarabekae ? narabekaeSlots : null,
				options: toOptionInputs(options),
				correct_index: correctIndex,
				explanation_html: explanationHtml.trim(),
				points_weight: Number(pointsWeight) || 1,
				audio_media_id: audioMediaId || null,
				audio_script: sanitizeScriptTurns(audioScript),
				audio_pause_sec: normalizeAudioPauseSec(audioPauseSec),
				image_media_id: imageMediaId || null,
				grammar_point_id: grammarPointId.trim() || null,
				kanji_id: kanjiId.trim() || null,
				kotoba_id: kotobaId.trim() || null,
				is_active: isActive,
				...(currentId ? { version } : {})
			};

			const saved = currentId
				? await updateJlptAdminQuestionUseCase.exec(currentId, payload)
				: await createJlptAdminQuestionUseCase.exec(payload);

			currentId = saved.id;
			aiDraftNeedsSave = false;
			version = saved.version;
			audioMediaId = saved.audio_media_id ?? null;
			audioUrl = saved.audio_url ?? '';
			options = normalizeOptionsForMondai(saved.mondai_type, saved.options);
			toast.success('Soal JLPT berhasil disimpan.');
			if (!detail) {
				await goto(resolve(`/admin/jlpt/questions/${saved.id}` as Pathname), {
					replaceState: true
				});
			}
		} catch (cause) {
			if (cause instanceof JlptApiError) {
				fieldErrors = cause.fieldErrors;
				toast.error(cause.message);
			} else {
				toast.error(cause instanceof Error ? cause.message : 'Gagal menyimpan soal JLPT.');
			}
		} finally {
			saving = false;
		}
	}

	async function handleRenderAudio() {
		if (!currentId || aiDraftNeedsSave) {
			toast.error('Simpan soal terlebih dahulu sebelum merender audio TTS.');
			return;
		}
		renderingAudio = true;
		try {
			const res = await renderJlptAdminQuestionAudioUseCase.exec(currentId);
			const refreshed = await getJlptAdminQuestionUseCase.exec(currentId);
			version = refreshed.version;
			audioMediaId = refreshed.audio_media_id ?? null;
			audioUrl = refreshed.audio_url ?? res.audio_url ?? '';
			options = normalizeOptionsForMondai(refreshed.mondai_type, refreshed.options);
			toast.success(
				`Audio TTS selesai (${res.rendered_count} dirender, ${res.cached_count} dari cache).`
			);
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal merender audio TTS.');
		} finally {
			renderingAudio = false;
		}
	}
</script>

<div class="space-y-6">
	<ManagementPageHeader
		title={currentId ? 'Edit Soal JLPT' : 'Tambah Soal JLPT'}
		description="Konfigurasikan soal bank JLPT sesuai tipe mondai resmi, opsi jawaban, dan audio Choukai."
	>
		{#snippet actions()}
			<Button variant="outline" href={resolve('/admin/jlpt/questions')}>
				<ArrowLeft class="mr-1.5 size-4" aria-hidden="true" />
				Kembali ke Bank Soal
			</Button>
			<AIGenerationDialog
				feature="jlpt"
				title={usage === 'placement' ? 'Buat kandidat Placement Test' : 'Buat kandidat soal JLPT'}
				disabled={saving || renderingAudio || uploadingImage || isAssignedToPackage}
				single
				makeRequest={generationRequest}
				generate={generateJlpt}
				items={(result) => result.questions}
				apply={(_result, candidates, request) => applyQuestion(candidates[0], request)}
				regenerate={async (request, _result, _candidate, all, signal) => {
					const { data } = await generateJlpt(
						{ ...request, count: 1, exclude: all.map(candidateKey) },
						signal
					);
					return data.questions[0];
				}}
			>
				{#snippet fields()}
					<p>
						{level} · {getMondaiMeta(mondaiType).label}. Pilih satu kandidat untuk mengganti isi
						soal di editor.
					</p>
					{#if stimulusGroup}<p>Stimulus bersama: {stimulusGroup.label}</p>{/if}
					<label class="grid gap-1">Topik <Input bind:value={aiTopic} maxlength={160} /></label>
					<label class="grid gap-1">
						Materi sumber (opsional) <Textarea bind:value={aiSource} maxlength={8000} rows={3} />
					</label>
					<AISourceFile maxLength={8000} onImport={(value) => (aiSource = value)} />
					<div class="grid gap-1">
						<label for="jlpt-ai-difficulty">Target kesulitan</label>
						<Select.Root type="single" items={aiDifficultyOptions} bind:value={aiDifficultyValue}>
							<Select.Trigger id="jlpt-ai-difficulty" class="h-9 w-full">
								<Select.Value />
							</Select.Trigger>
							<Select.Content>
								{#each aiDifficultyOptions as option (option.value)}
									<Select.Item value={option.value} label={option.label} />
								{/each}
							</Select.Content>
						</Select.Root>
					</div>
					<label class="grid gap-1">
						Jumlah kandidat <Input type="number" min={1} max={5} required bind:value={aiCount} />
					</label>
				{/snippet}
				{#snippet itemPreview(candidate: JlptGenerationDraft)}
					{@const q = candidate.question}
					<p class="font-medium" lang="ja">{q.prompt_text}</p>
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<div>{@html sanitizeHtml(q.prompt_html)}</div>
					{#if q.narabekae_slots}
						<JlptNarabekaeDisplay slots={q.narabekae_slots} />
					{/if}
					{#each q.audio_script as turn, index (index)}
						<p lang="ja">{turn.speaker}: {turn.text}</p>
					{/each}
					<ol class="list-decimal pl-5">
						{#each q.options as option, index (index)}
							<li>
								{option.label || option.script_text}{q.correct_index === index
									? ' — kunci jawaban'
									: ''}
							</li>
						{/each}
					</ol>
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<div>{@html sanitizeHtml(q.explanation_html)}</div>
					<p>
						Tinjau kesulitan ({aiDifficulty.find((option) => option.value === candidate.difficulty)
							?.label}): {candidate.difficulty_rationale}
					</p>
				{/snippet}
			</AIGenerationDialog>
		{/snippet}
	</ManagementPageHeader>
	{#if difficultyReview}
		<p role="status" class="rounded-lg border p-3 text-sm">
			Perkiraan kesulitan AI — {difficultyReview}. Periksa kembali sebelum mengaktifkan soal.
		</p>
	{/if}

	{#if isAssignedToPackage}
		<div
			class="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
		>
			Soal ini sedang terpasang di paket mock <strong>{detail?.assigned_package_title}</strong>
			. Level dan penggunaan (`mock`) tidak dapat diubah selama soal masih terpasang.
		</div>
	{/if}

	<form class="space-y-6" onsubmit={handleSave}>
		<Card.Root>
			<Card.Header>
				<Card.Title>Klasifikasi Soal</Card.Title>
			</Card.Header>
			<Card.Content class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<div>
					<Label for="jlpt-level">Level JLPT</Label>
					<Select.Root
						type="single"
						items={levelOptions}
						value={level}
						disabled={isAssignedToPackage}
						onValueChange={(value) => {
							const next = levelOptions.find((option) => option.value === value);
							if (!next) return;
							level = next.value;
							handleLevelOrSectionChange();
						}}
					>
						<Select.Trigger id="jlpt-level" class="mt-1 h-9 w-full">
							<Select.Value />
						</Select.Trigger>
						<Select.Content>
							{#each levelOptions as option (option.value)}
								<Select.Item value={option.value} label={option.label} />
							{/each}
						</Select.Content>
					</Select.Root>
				</div>

				<div>
					<Label for="jlpt-section">Bagian (Section)</Label>
					<Select.Root
						type="single"
						items={sectionOptions}
						bind:value={
							() => section,
							(value: string) => {
								const next = sectionOptions.find((option) => option.value === value);
								if (!next) return;
								section = next.value;
								handleLevelOrSectionChange();
							}
						}
					>
						<Select.Trigger id="jlpt-section" class="mt-1 h-9 w-full">
							<Select.Value />
						</Select.Trigger>
						<Select.Content>
							{#each sectionOptions as option (option.value)}
								<Select.Item value={option.value} label={option.label} />
							{/each}
						</Select.Content>
					</Select.Root>
				</div>

				<div>
					<Label for="jlpt-mondai">Tipe Mondai Resmi</Label>
					<Select.Root
						type="single"
						items={mondaiOptions}
						value={mondaiType}
						onValueChange={(value) => {
							const next = mondaiOptions.find((option) => option.value === value);
							if (!next) return;
							mondaiType = next.value;
							handleMondaiChange(mondaiType);
						}}
					>
						<Select.Trigger id="jlpt-mondai" class="mt-1 h-9 w-full">
							<Select.Value />
						</Select.Trigger>
						<Select.Content>
							{#each mondaiOptions as option (option.value)}
								<Select.Item value={option.value} label={option.label} />
							{/each}
						</Select.Content>
					</Select.Root>
				</div>

				<div>
					<Label for="jlpt-usage">Penggunaan</Label>
					<Select.Root
						type="single"
						items={usageOptions}
						value={usage}
						disabled={isAssignedToPackage}
						onValueChange={(value) => {
							const next = usageOptions.find((option) => option.value === value);
							if (!next) return;
							usage = next.value;
							if (usage === 'mock' && level === 'KANA') {
								level = 'N5';
								handleLevelOrSectionChange();
							}
						}}
					>
						<Select.Trigger id="jlpt-usage" class="mt-1 h-9 w-full">
							<Select.Value />
						</Select.Trigger>
						<Select.Content>
							{#each usageOptions as option (option.value)}
								<Select.Item value={option.value} label={option.label} />
							{/each}
						</Select.Content>
					</Select.Root>
				</div>

				<div class="sm:col-span-2">
					{#key `${level}:${section}`}
						<ManagementAsyncSelect
							id="jlpt-stimulus"
							label="Grup Stimulus (Opsional — Bacaan / Infografis / Audio Bersama)"
							placeholder="Cari grup stimulus..."
							value={stimulusGroup}
							search={searchStimulusGroups}
							onValueChange={(option) => {
								stimulusGroup = option;
								stimulusScope = `${level}:${section}`;
							}}
						/>
					{/key}
				</div>

				<div>
					<Label for="jlpt-points">Bobot Poin Default</Label>
					<Input
						id="jlpt-points"
						type="number"
						min={0.5}
						max={20}
						step={0.5}
						bind:value={pointsWeight}
						class="mt-1"
					/>
				</div>

				<div class="flex items-end pb-2">
					<label class="inline-flex items-center gap-2 text-sm font-medium">
						<input type="checkbox" bind:checked={isActive} class="size-4 accent-primary" />
						Soal Aktif
					</label>
				</div>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title>Pertanyaan & Stimulus</Card.Title>
			</Card.Header>
			<Card.Content class="space-y-4">
				<div>
					<Label for="jlpt-prompt-text">Teks Pertanyaan (Wajib)</Label>
					<Textarea
						id="jlpt-prompt-text"
						bind:value={promptText}
						rows={3}
						placeholder="Contoh: つぎの ぶんの ＿＿＿ の ことばは どう よみますか。"
						class="mt-1"
					/>
					{#if fieldErrors.prompt_text}
						<p class="mt-1 text-xs text-destructive">{fieldErrors.prompt_text}</p>
					{/if}
				</div>

				<div>
					<Label for="jlpt-prompt-html">
						HTML Pertanyaan (Opsional, untuk garis bawah / ruby furigana)
					</Label>
					<Textarea
						id="jlpt-prompt-html"
						bind:value={promptHtml}
						rows={2}
						placeholder="Contoh: きのう <u>学校</u>へ 行きました。"
						class="mt-1 font-mono text-xs"
					/>
				</div>

				{#if isNarabekae}
					<div
						class="space-y-3 rounded-xl border border-amber-200 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/20"
					>
						<h3 class="text-sm font-semibold text-foreground">
							Konfigurasi Susun Kalimat (Narabekae ★)
						</h3>
						<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
							<div>
								<Label>Teks Awal (Prefix)</Label>
								<Input
									bind:value={narabekaeSlots.prefix}
									placeholder="きのう 友だちと "
									class="mt-1"
								/>
							</div>
							<div>
								<Label for="jlpt-star-slot">Posisi ★ (0–3)</Label>
								<Select.Root
									type="single"
									items={starSlotOptions}
									value={String(narabekaeSlots.star_slot)}
									onValueChange={(value) => (narabekaeSlots.star_slot = Number(value))}
								>
									<Select.Trigger id="jlpt-star-slot" class="mt-1 h-9 w-full">
										<Select.Value />
									</Select.Trigger>
									<Select.Content>
										{#each starSlotOptions as option (option.value)}
											<Select.Item value={option.value} label={option.label} />
										{/each}
									</Select.Content>
								</Select.Root>
							</div>
							<div>
								<Label>Teks Akhir (Suffix)</Label>
								<Input bind:value={narabekaeSlots.suffix} placeholder=" ました。" class="mt-1" />
							</div>
						</div>
						<JlptNarabekaeDisplay slots={narabekaeSlots} />
					</div>
				{/if}

				<div class="space-y-2">
					<Label>Gambar Soal / Situasi (Opsional, maks 2 MB)</Label>
					<div class="flex flex-wrap items-center gap-3">
						<label class="inline-flex cursor-pointer items-center">
							<input
								type="file"
								accept="image/png,image/jpeg,image/webp"
								class="sr-only"
								disabled={uploadingImage}
								onchange={handleQuestionImageUpload}
							/>
							<span
								class="inline-flex h-9 items-center gap-1.5 rounded-md border border-input bg-background px-3 text-xs font-medium hover:bg-accent"
							>
								<Upload class="size-3.5" />
								{uploadingImage ? 'Mengunggah...' : 'Upload Gambar'}
							</span>
						</label>
						{#if imageUrl}
							<div
								class="relative inline-flex items-center gap-2 rounded-lg border border-border p-1.5"
							>
								<img
									src={imageUrl}
									alt="Pratinjau gambar soal"
									class="h-14 w-auto rounded object-contain"
								/>
								<Button
									type="button"
									size="icon"
									variant="ghost"
									class="size-7 text-destructive"
									onclick={() => {
										imageMediaId = null;
										imageUrl = '';
									}}
								>
									<X class="size-4" />
								</Button>
							</div>
						{/if}
					</div>
				</div>

				{#if isChoukai}
					<div class="space-y-3 pt-2">
						<div class="max-w-xs">
							<Label for="jlpt-audio-pause">Jeda Jawab Otomatis Setelah Audio (detik)</Label>
							<Input
								id="jlpt-audio-pause"
								type="number"
								min={1}
								max={60}
								bind:value={audioPauseSec}
								class="mt-1"
							/>
						</div>

						<JlptTtsScriptEditor
							bind:turns={audioScript}
							{searchVoices}
							{audioMediaId}
							{audioUrl}
							canRender={Boolean(currentId) && !aiDraftNeedsSave}
							rendering={renderingAudio}
							onRenderAudio={() => void handleRenderAudio()}
							onAudioUploaded={(id, url) => {
								audioMediaId = id;
								audioUrl = url;
								toast.success('Berkas MP3 berhasil diunggah.');
							}}
							onClearAudio={() => {
								audioMediaId = null;
								audioUrl = '';
							}}
						/>
					</div>
				{/if}
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<div class="flex items-center justify-between">
					<Card.Title>
						Pilihan Jawaban ({options.length} Opsi{isSokuji ? ' — Sokuji Outou' : ''})
					</Card.Title>
					<Badge variant="outline">Jawaban Benar: Opsi {correctIndex + 1}</Badge>
				</div>
			</Card.Header>
			<Card.Content class="space-y-3">
				{#each options as opt, idx (idx)}
					<div
						class="space-y-2 rounded-xl border p-3 {correctIndex === idx
							? 'border-emerald-400 bg-emerald-50/40 dark:border-emerald-800 dark:bg-emerald-950/20'
							: 'border-border bg-card'}"
					>
						<div class="flex flex-wrap items-center justify-between gap-2">
							<label class="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold">
								<input
									type="radio"
									name="correct_index"
									value={idx}
									checked={correctIndex === idx}
									onchange={() => (correctIndex = idx)}
									class="size-4 accent-emerald-600"
								/>
								Opsi {idx + 1}
							</label>

							<label class="inline-flex cursor-pointer items-center">
								<input
									type="file"
									accept="image/png,image/jpeg,image/webp"
									class="sr-only"
									onchange={(e) => void handleOptionImageUpload(idx, e)}
								/>
								<span class="text-xs text-primary-ink hover:underline">+ Gambar Opsi</span>
							</label>
						</div>

						<Input bind:value={opt.label} placeholder={`Teks pilihan ${idx + 1}`} />

						{#if opt.image_url}
							<div class="flex items-center gap-2">
								<img
									src={opt.image_url}
									alt={`Gambar opsi ${idx + 1}`}
									class="h-14 rounded border border-border object-contain"
								/>
								<Button
									type="button"
									size="sm"
									variant="ghost"
									class="text-xs text-destructive"
									onclick={() => {
										opt.image_media_id = null;
										opt.image_url = '';
									}}
								>
									Hapus Gambar
								</Button>
							</div>
						{/if}

						{#if isSokuji}
							<div class="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
								<div class="sm:col-span-2">
									<Label class="text-[11px] text-muted-foreground">
										Skrip Audio Opsi (Sokuji TTS)
									</Label>
									<Input
										bind:value={opt.script_text}
										placeholder="例：どういたしまして。"
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div>
									<ListeningAdminVoiceSelect
										id={`jlpt-option-voice-${idx}`}
										label="Suara Opsi"
										value={opt.voice}
										onValueChange={(voice) => (opt.voice = voice)}
										search={searchVoices}
									/>
								</div>
							</div>
							{#if opt.audio_url}
								<audio controls src={opt.audio_url} class="h-8 w-full"></audio>
							{/if}
						{/if}
					</div>
				{/each}
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title>Pembahasan & Tautan Materi (Opsional)</Card.Title>
			</Card.Header>
			<Card.Content class="space-y-4">
				<div>
					<Label for="jlpt-explanation">Pembahasan (HTML / Teks — muncul setelah submit)</Label>
					<Textarea
						id="jlpt-explanation"
						bind:value={explanationHtml}
						rows={4}
						placeholder="Jelaskan mengapa opsi tersebut benar dan perbedaan dengan pengecoh lainnya..."
						class="mt-1"
					/>
				</div>

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<div>
						<Label for="jlpt-grammar-id">Grammar Point ID (Opsional)</Label>
						<Input
							id="jlpt-grammar-id"
							bind:value={grammarPointId}
							placeholder="UUID grammar_point"
							class="mt-1 font-mono text-xs"
						/>
					</div>
					<div>
						<Label for="jlpt-kanji-id">Kanji ID (Opsional)</Label>
						<Input
							id="jlpt-kanji-id"
							bind:value={kanjiId}
							placeholder="UUID kanji"
							class="mt-1 font-mono text-xs"
						/>
					</div>
					<div>
						<Label for="jlpt-kotoba-id">Kotoba ID (Opsional)</Label>
						<Input
							id="jlpt-kotoba-id"
							bind:value={kotobaId}
							placeholder="UUID kotoba"
							class="mt-1 font-mono text-xs"
						/>
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<div class="flex items-center justify-end gap-3">
			<Button type="button" variant="outline" href={resolve('/admin/jlpt/questions')}>Batal</Button>
			<Button type="submit" disabled={saving}>
				<Save class="mr-1.5 size-4" aria-hidden="true" />
				{saving ? 'Menyimpan...' : 'Simpan Soal'}
			</Button>
		</div>
	</form>
</div>
