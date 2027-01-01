<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import type { Pathname } from '$app/types';
	import { onMount } from 'svelte';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import type { GrammarGenerationRequest } from '$dependencies/grammar.dependency';
	import type { JlptGenerationRequest } from '$dependencies/jlpt.dependency';
	import type { KanjiGenerationRequest } from '$dependencies/kanji.dependency';
	import type { ListeningGenerationRequest } from '$dependencies/listening.dependency';
	import type { KotobaGenerationRequest } from '$features/kotoba/domain/entities/kotoba-ai.entity';
	import type { QuestionGenerationRequest } from '$features/question/domain/entities/question-ai.entity';
	import { searchQuestionSetParents } from '$features/question/presentation/models/question-admin-content-form.model';
	import type { ReadingGenerationRequest } from '$features/reading/domain/entities/reading-ai.entity';
	import {
		getAllowedMondaiTypes,
		JLPT_SECTIONS,
		JLPT_SECTION_META,
		type JlptSection
	} from '$features/jlpt/domain/entities/jlpt.entity';
	import { LISTENING_DEFAULT_VOICE } from '$features/listening/domain/entities/listening.entity';
	import AIReviewFindings from '$lib/components/ai-review-findings.svelte';
	import AISourceFile from '$lib/components/ai-source-file.svelte';
	import ManagementAsyncSelect, {
		type AsyncSelectOption
	} from '$lib/components/management-async-select.svelte';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import * as Select from '$lib/components/ui/select';
	import { Textarea } from '$lib/components/ui/textarea';
	import { aiLevels } from '$lib/http/ai-generation';
	import {
		deleteAIJob,
		enqueueGeneration,
		getAIUsage,
		listAIJobs,
		reviewAIContent,
		type AIJob,
		type AIReview,
		type AIUsage,
		type GenerationFeature
	} from '$lib/http/ai-workspace';

	const features = {
		question: 'Question Sets',
		kotoba: 'Kotoba',
		reading: 'Dokkai',
		grammar: 'Bunpou',
		listening: 'Choukai',
		kanji: 'Kanji',
		jlpt: 'Bank Soal JLPT',
		review: 'Tinjauan'
	};
	const selectable = Object.keys(features).filter(
		(key): key is GenerationFeature => key !== 'review'
	);
	const jobStatus = {
		queued: 'Antre',
		running: 'Diproses',
		completed: 'Siap ditinjau',
		failed: 'Gagal'
	};
	const levelItems = aiLevels.map((value) => ({ value, label: value }));
	const reviewLevelItems = [...levelItems, { value: 'KANA', label: 'KANA' }];
	const reviewFeatureItems = selectable.map((value) => ({ value, label: features[value] }));
	const jlptUsageItems: { value: JlptGenerationRequest['usage']; label: string }[] = [
		{ value: 'mock', label: 'Mock' },
		{ value: 'placement', label: 'Placement' }
	];
	const jlptSectionItems = JLPT_SECTIONS.map((value) => ({
		value,
		label: JLPT_SECTION_META[value].label
	}));
	const usagePeriodItems = [7, 30, 90].map((days) => ({
		value: String(days),
		label: `${days} hari`
	}));
	const currency = new Intl.NumberFormat('id-ID', {
		style: 'currency',
		currency: 'USD',
		maximumFractionDigits: 6
	});

	let selected = $state<GenerationFeature[]>(['kotoba', 'reading']);
	let topics = $state('');
	let source = $state('');
	let pattern = $state('');
	let kanjiIds = $state('');
	let level = $state<(typeof aiLevels)[number]>('N5');
	let jlptUsage = $state<JlptGenerationRequest['usage']>('mock');
	let jlptSection = $state<JlptSection>('moji_goi');
	let jlptMondai = $state<JlptGenerationRequest['mondai_type']>('kanji_yomi');
	const allowedMondai = $derived(getAllowedMondaiTypes(level, jlptSection));
	$effect(() => {
		if (allowedMondai.length && !allowedMondai.some((mondai) => mondai.value === jlptMondai)) {
			jlptMondai = allowedMondai[0].value;
		}
	});
	let jobs = $state<AIJob[]>([]);
	let questionJob = $state<AIJob>();
	let questionParent = $state<'lesson' | 'module'>('lesson');
	let questionTarget = $state<AsyncSelectOption | null>(null);
	const questionParents = [
		{ value: 'lesson', label: 'Latihan lesson' },
		{ value: 'module', label: 'Ujian module' }
	];
	let usage = $state<AIUsage[]>([]);
	let days = $state(30);
	let queueBusy = $state(false);
	let jobsLoading = $state(false);
	let queueMessage = $state('');
	let queueErrors = $state<string[]>([]);
	let jobsError = $state('');
	let usageError = $state('');
	let deleting = $state('');
	let reviewText = $state('');
	let reviewLevel = $state('N5');
	let reviewFeature = $state<GenerationFeature>('reading');
	let review = $state<AIReview>();
	let reviewBusy = $state(false);
	let reviewError = $state('');
	let lifetime: AbortController;
	let usageRequest: AbortController | undefined;

	onMount(() => {
		lifetime = new AbortController();
		void refreshJobs();
		void refreshUsage();
		const timer = window.setInterval(() => {
			if (
				!document.hidden &&
				jobs.some((job) => job.status === 'queued' || job.status === 'running')
			) {
				void refreshJobs();
			}
		}, 5000);
		return () => {
			window.clearInterval(timer);
			lifetime.abort();
			usageRequest?.abort();
		};
	});

	function message(error: unknown) {
		return error instanceof Error ? error.message : 'Permintaan AI gagal.';
	}

	async function refreshJobs() {
		if (jobsLoading || lifetime.signal.aborted) return;
		jobsLoading = true;
		try {
			jobs = await listAIJobs(lifetime.signal);
			jobsError = '';
		} catch (error) {
			if (!lifetime.signal.aborted) jobsError = message(error);
		} finally {
			jobsLoading = false;
		}
	}

	async function refreshUsage() {
		usageRequest?.abort();
		const controller = new AbortController();
		usageRequest = controller;
		usageError = '';
		try {
			const result = await getAIUsage(days, controller.signal);
			if (!controller.signal.aborted) usage = result;
		} catch (error) {
			if (!controller.signal.aborted) usageError = message(error);
		}
	}

	function jobLink(job: AIJob) {
		const params = new SvelteURLSearchParams({ ai_job: job.id });
		let path: string;
		switch (job.feature) {
			case 'question':
				return;
			case 'kotoba':
				path = resolve('/(protected)/admin/kotoba/[id]', { id: 'new' });
				break;
			case 'reading':
				path = resolve('/(protected)/admin/dokkai/[id]', { id: 'new' });
				break;
			case 'grammar':
				path = resolve('/(protected)/admin/bunpou/points/[id]', { id: 'new' });
				break;
			case 'listening':
				path = resolve('/(protected)/admin/choukai/[id]', { id: 'new' });
				break;
			case 'kanji':
				if (!job.target_id) return;
				path = resolve('/(protected)/admin/kanji/[id]', { id: job.target_id });
				break;
			case 'jlpt':
				path = resolve('/(protected)/admin/jlpt/questions/[id]', { id: 'new' });
				params.set('level', job.level ?? '');
				params.set('usage', job.usage ?? '');
				params.set('section', job.section ?? '');
				params.set('mondai', job.mondai_type ?? '');
				break;
			case 'review':
				return;
		}
		return `${path}?${params}`;
	}

	function chooseQuestionTarget(job: AIJob) {
		questionParent = 'lesson';
		questionTarget = null;
		questionJob = job;
	}

	function openQuestionEditor() {
		if (!questionJob || !questionTarget) return;
		const params = new URLSearchParams({ tab: 'questions', set: 'new', ai_job: questionJob.id });
		void goto(
			resolve(`/admin/content/${questionParent}/${questionTarget.value}?${params}` as Pathname)
		);
		questionJob = undefined;
	}

	function topicsFrom(value: string) {
		return [
			...new Set(
				value
					.split(/\r?\n/)
					.map((line) => line.trim())
					.filter(Boolean)
			)
		];
	}

	function inputFor(
		feature: Exclude<GenerationFeature, 'kanji'>,
		topic: string,
		reference: string
	) {
		switch (feature) {
			case 'question':
				return {
					source_type: reference ? 'text' : 'topic',
					topic,
					level,
					count: 5,
					option_count: 4,
					source_text: reference || undefined,
					instruction_language: 'id',
					include_explanation: true,
					difficulty: 'mixed',
					additional_instruction: reference ? `Fokus topik: ${topic}` : '',
					exclude: []
				} satisfies QuestionGenerationRequest;
			case 'kotoba':
				return {
					mode: 'generate_topic',
					topic,
					source: reference,
					level,
					count: 10,
					exclude: []
				} satisfies KotobaGenerationRequest;
			case 'reading':
				return {
					mode: 'full',
					topic,
					source: reference,
					level,
					paragraph_count: 2,
					question_count: 4,
					option_count: 4,
					difficulty: 'mixed',
					include_translation: true,
					include_explanation: true
				} satisfies ReadingGenerationRequest;
			case 'grammar':
				return {
					level,
					mode: 'full',
					pattern: pattern.trim(),
					count: 4,
					exclude: [],
					source: [`Tema: ${topic}`, reference].filter(Boolean).join('\n')
				} satisfies GrammarGenerationRequest;
			case 'listening':
				return {
					level,
					item_type: 'kadai',
					topic,
					count: 3,
					turn_count: 6,
					source: reference,
					exclude: [],
					voices: [LISTENING_DEFAULT_VOICE, 'ja-JP-KeitaNeural']
				} satisfies ListeningGenerationRequest;
			case 'jlpt':
				return {
					level,
					section: jlptSection,
					mondai_type: jlptMondai,
					usage: jlptUsage,
					topic,
					source: reference,
					count: 3,
					difficulty: 'mixed'
				} satisfies JlptGenerationRequest;
		}
	}

	async function queueBatch(event: SubmitEvent) {
		event.preventDefault();
		if (queueBusy) return;
		queueMessage = '';
		queueErrors = [];
		const themes = topicsFrom(topics);
		const ids = selected.includes('kanji') ? topicsFrom(kanjiIds) : [];
		const byTopic = selected.filter((feature) => feature !== 'kanji');
		const reference = source.trim();
		const count = themes.length * byTopic.length + ids.length;
		if (
			!count ||
			count > 12 ||
			(byTopic.length > 0 && !themes.length) ||
			(selected.includes('kanji') &&
				(!ids.length || ids.some((id) => !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id))))
		) {
			queueErrors = [
				'Pilih modul, isi topik dan/atau ID Kanji yang valid, maksimal 12 pekerjaan per pengajuan.'
			];
			return;
		}
		if (selected.includes('jlpt') && !allowedMondai.some(({ value }) => value === jlptMondai)) {
			queueErrors = ['Pilih Mondai yang sesuai dengan level dan bagian JLPT.'];
			return;
		}
		if (
			themes.some((topic) => topic.length > 160) ||
			(selected.includes('grammar') &&
				(!pattern.trim() || themes.some((topic) => reference.length + topic.length + 7 > 8000)))
		) {
			queueErrors = [
				'Topik maksimal 160 karakter. Bunpou membutuhkan pola dan gabungan tema serta sumber maksimal 8.000 karakter.'
			];
			return;
		}
		const requests: { feature: GenerationFeature; name: string; request: object }[] =
			themes.flatMap((topic) =>
				byTopic.map((feature) => ({
					feature,
					name: topic,
					request: inputFor(feature, topic, reference)
				}))
			);
		for (const id of ids) {
			requests.push({
				feature: 'kanji',
				name: id,
				request: { id, level, count: 6, exclude: [] } satisfies KanjiGenerationRequest
			});
		}
		queueBusy = true;
		let queued = 0;
		try {
			for (const task of requests) {
				if (lifetime.signal.aborted) return;
				try {
					const { data } = await enqueueGeneration(task.feature, task.request, lifetime.signal);
					jobs = [data, ...jobs.filter((job) => job.id !== data.id)];
					queued++;
				} catch (error) {
					queueErrors = [
						...queueErrors,
						`${features[task.feature]} (${task.name}): ${message(error)}`
					];
				}
			}
			queueMessage = `${queued} dari ${requests.length} pekerjaan masuk antrean.`;
		} finally {
			queueBusy = false;
			await refreshJobs();
		}
	}

	async function remove(job: AIJob) {
		if (deleting) return;
		deleting = job.id;
		try {
			await deleteAIJob(job.id);
			jobs = jobs.filter(({ id }) => id !== job.id);
		} catch (error) {
			jobsError = message(error);
		} finally {
			deleting = '';
		}
	}

	async function runReview(event: SubmitEvent) {
		event.preventDefault();
		if (reviewBusy) return;
		reviewBusy = true;
		review = undefined;
		reviewError = '';
		try {
			const result = await reviewAIContent(
				reviewLevel,
				reviewFeature,
				reviewText.trim(),
				lifetime.signal
			);
			review = result.data;
			await refreshUsage();
		} catch (error) {
			if (!lifetime.signal.aborted) reviewError = message(error);
		} finally {
			reviewBusy = false;
		}
	}
</script>

<div class="grid gap-6">
	<ManagementPageHeader
		title="Ruang Kerja AI"
		description="Siapkan draf lintas modul, tinjau isi materi, dan pantau pemakaian AI."
	/>
	<section class="grid gap-3 rounded-lg border p-4" aria-labelledby="batch-heading">
		<h2 id="batch-heading" class="text-lg font-semibold">Generasi lintas modul</h2>
		<p class="text-sm text-muted-foreground">
			Gunakan tema, level, dan sumber yang sama. Setiap tema membuat satu pekerjaan per modul yang
			dipilih. Jangan masukkan data pribadi siswa.
		</p>
		<form onsubmit={queueBatch}>
			<fieldset disabled={queueBusy} class="grid gap-3">
				<fieldset class="flex flex-wrap gap-3">
					<legend class="mb-2 font-medium">Modul tujuan</legend>
					{#each selectable as feature (feature)}
						<label class="flex items-center gap-2">
							<input type="checkbox" value={feature} bind:group={selected} />
							{features[feature]}
						</label>
					{/each}
				</fieldset>
				<div class="grid gap-3 sm:grid-cols-[1fr_8rem]">
					{#if selected.some((feature) => feature !== 'kanji')}
						<label class="grid gap-1">
							Topik (satu per baris)<Textarea
								bind:value={topics}
								rows={3}
								required
								maxlength={2000}
								placeholder={'Belanja di minimarket\nMemesan makanan'}
							/>
						</label>
					{/if}
					<div class="grid content-start gap-1">
						<label for="ai-batch-level">Level</label>
						<Select.Root
							type="single"
							items={levelItems}
							value={level}
							disabled={queueBusy}
							onValueChange={(value) => (level = aiLevels.find((item) => item === value) ?? level)}
						>
							<Select.Trigger id="ai-batch-level" class="h-9 w-full">
								<Select.Value />
							</Select.Trigger>
							<Select.Content>
								{#each levelItems as { value, label } (value)}
									<Select.Item {value} {label}>{label}</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
					</div>
				</div>
				{#if selected.includes('grammar')}
					<label class="grid gap-1">
						Pola Bunpou <Input
							bind:value={pattern}
							maxlength={160}
							required
							placeholder="〜たいです"
						/>
					</label>
				{/if}
				{#if selected.includes('kanji')}
					<label class="grid gap-1">
						ID entri Kanji (satu per baris, dari URL editor)<Textarea
							bind:value={kanjiIds}
							rows={2}
							required
							maxlength={450}
						/>
					</label>
				{/if}
				{#if selected.includes('jlpt')}
					<div class="grid gap-3 sm:grid-cols-3">
						<div class="grid gap-1">
							<label for="ai-batch-jlpt-usage">Bank JLPT</label>
							<Select.Root
								type="single"
								items={jlptUsageItems}
								value={jlptUsage}
								disabled={queueBusy}
								onValueChange={(value) =>
									(jlptUsage =
										jlptUsageItems.find((item) => item.value === value)?.value ?? jlptUsage)}
							>
								<Select.Trigger id="ai-batch-jlpt-usage" class="h-9 w-full">
									<Select.Value />
								</Select.Trigger>
								<Select.Content>
									{#each jlptUsageItems as { value, label } (value)}
										<Select.Item {value} {label}>{label}</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						</div>
						<div class="grid gap-1">
							<label for="ai-batch-jlpt-section">Bagian</label>
							<Select.Root
								type="single"
								items={jlptSectionItems}
								value={jlptSection}
								disabled={queueBusy}
								onValueChange={(value) =>
									(jlptSection = JLPT_SECTIONS.find((section) => section === value) ?? jlptSection)}
							>
								<Select.Trigger id="ai-batch-jlpt-section" class="h-9 w-full">
									<Select.Value />
								</Select.Trigger>
								<Select.Content>
									{#each jlptSectionItems as { value, label } (value)}
										<Select.Item {value} {label}>{label}</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						</div>
						<div class="grid gap-1">
							<label for="ai-batch-jlpt-mondai">Mondai</label>
							<Select.Root
								type="single"
								items={allowedMondai}
								value={allowedMondai.length ? jlptMondai : ''}
								disabled={queueBusy}
								required
								onValueChange={(value) =>
									(jlptMondai =
										allowedMondai.find((item) => item.value === value)?.value ?? jlptMondai)}
							>
								<Select.Trigger id="ai-batch-jlpt-mondai" class="h-9 w-full">
									<Select.Value />
								</Select.Trigger>
								<Select.Content>
									{#each allowedMondai as { value, label } (value)}
										<Select.Item {value} {label}>{label}</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						</div>
					</div>
				{/if}
				{#if selected.some((feature) => feature !== 'kanji')}
					<label class="grid gap-1">
						Materi sumber bersama (opsional)<Textarea
							bind:value={source}
							maxlength={8000}
							rows={4}
						/>
					</label>
					<AISourceFile maxLength={8000} onImport={(value) => (source = value)} />
				{/if}
				<Button type="submit" class="justify-self-start" disabled={queueBusy}>
					{queueBusy ? 'Mengirim…' : 'Masukkan ke antrean'}
				</Button>
			</fieldset>
		</form>
		{#if queueMessage}<p role="status">{queueMessage}</p>{/if}
		{#each queueErrors as error, index (index)}<p role="alert" class="text-destructive">
				{error}
			</p>{/each}
	</section>

	<section class="grid gap-3 rounded-lg border p-4" aria-labelledby="jobs-heading">
		<div class="flex items-center justify-between gap-3">
			<h2 id="jobs-heading" class="text-lg font-semibold">Pekerjaan saya</h2>
			<Button variant="outline" size="sm" disabled={jobsLoading} onclick={() => void refreshJobs()}>
				Muat ulang
			</Button>
		</div>
		<p class="text-sm text-muted-foreground">
			Hasil tersedia selama 24 jam. Buka editor untuk meninjau dan menyimpan draf.
		</p>
		{#if jobsError}<p role="alert" class="text-destructive">{jobsError}</p>{/if}
		{#each jobs as job (job.id)}
			{@const link = job.status === 'completed' ? jobLink(job) : undefined}
			<div class="flex flex-wrap items-center justify-between gap-3 border-t py-2">
				<div>
					<p>
						{features[job.feature]}{job.topic ? ` · ${job.topic}` : ''}{job.level
							? ` · ${job.level}`
							: ''}
					</p>
					<p class="text-sm text-muted-foreground">
						{jobStatus[job.status]}{job.error_message ? ` · ${job.error_message}` : ''}
					</p>
				</div>
				<div class="flex flex-wrap gap-2">
					{#if link}<Button size="sm" variant="secondary" href={link}>
							Pratinjau di editor
						</Button>{/if}
					{#if job.feature === 'question' && job.status === 'completed'}
						<Button size="sm" variant="secondary" onclick={() => chooseQuestionTarget(job)}>
							Pratinjau di editor
						</Button>
					{/if}
					{#if job.status !== 'running'}
						<Button
							size="sm"
							variant="outline"
							disabled={Boolean(deleting)}
							onclick={() => void remove(job)}
						>
							{job.status === 'queued' ? 'Batalkan' : 'Hapus hasil'}
						</Button>
					{/if}
				</div>
			</div>
		{:else}
			<p>{jobsLoading ? 'Memuat pekerjaan…' : 'Belum ada pekerjaan.'}</p>
		{/each}
	</section>

	<Dialog.Root
		open={Boolean(questionJob)}
		onOpenChange={(open) => {
			if (!open) questionJob = undefined;
		}}
	>
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Pilih tujuan question set</Dialog.Title>
				<Dialog.Description>
					Hasil AI dibuka di editor tujuan dan belum disimpan.
				</Dialog.Description>
			</Dialog.Header>
			<div class="grid gap-2">
				<label for="ai-question-parent" class="text-sm font-medium">Jenis question set</label>
				<Select.Root
					type="single"
					items={questionParents}
					value={questionParent}
					onValueChange={(value) => {
						if (value !== 'lesson' && value !== 'module') return;
						questionParent = value;
						questionTarget = null;
					}}
				>
					<Select.Trigger id="ai-question-parent" class="w-full"><Select.Value /></Select.Trigger>
					<Select.Content>
						{#each questionParents as { value, label } (value)}
							<Select.Item {value} {label}>{label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
			{#key questionParent}
				<ManagementAsyncSelect
					id="ai-question-target"
					label={questionParent === 'lesson' ? 'Lesson tujuan' : 'Module tujuan'}
					placeholder={questionParent === 'lesson' ? 'Cari lesson...' : 'Cari module...'}
					value={questionTarget}
					search={(query) => searchQuestionSetParents(questionParent, query)}
					onValueChange={(option) => (questionTarget = option)}
				/>
			{/key}
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (questionJob = undefined)}>
					Batal
				</Button>
				<Button type="button" disabled={!questionTarget} onclick={openQuestionEditor}>
					Buka editor
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>

	<section class="grid gap-3 rounded-lg border p-4" aria-labelledby="review-heading">
		<h2 id="review-heading" class="text-lg font-semibold">Tinjau materi</h2>
		<form onsubmit={runReview}>
			<fieldset disabled={reviewBusy} class="grid gap-3">
				<div class="grid gap-3 sm:grid-cols-2">
					<div class="grid gap-1">
						<label for="ai-review-feature">Modul</label>
						<Select.Root
							type="single"
							items={reviewFeatureItems}
							value={reviewFeature}
							disabled={reviewBusy}
							onValueChange={(value) =>
								(reviewFeature = selectable.find((item) => item === value) ?? reviewFeature)}
						>
							<Select.Trigger id="ai-review-feature" class="h-9 w-full">
								<Select.Value />
							</Select.Trigger>
							<Select.Content>
								{#each reviewFeatureItems as { value, label } (value)}
									<Select.Item {value} {label}>{label}</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
					</div>
					<div class="grid gap-1">
						<label for="ai-review-level">Level</label>
						<Select.Root
							type="single"
							items={reviewLevelItems}
							bind:value={reviewLevel}
							disabled={reviewBusy}
						>
							<Select.Trigger id="ai-review-level" class="h-9 w-full">
								<Select.Value />
							</Select.Trigger>
							<Select.Content>
								{#each reviewLevelItems as { value, label } (value)}
									<Select.Item {value} {label}>{label}</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
					</div>
				</div>
				<label class="grid gap-1">
					Materi yang ditinjau <Textarea
						bind:value={reviewText}
						rows={5}
						maxlength={20000}
						required
					/>
				</label>
				<AISourceFile maxLength={20000} onImport={(value) => (reviewText = value)} />
				<Button type="submit" class="justify-self-start">
					{reviewBusy ? 'Meninjau…' : 'Tinjau dengan AI'}
				</Button>
			</fieldset>
		</form>
		{#if reviewError}<p role="alert" class="text-destructive">{reviewError}</p>{/if}
		{#if review}<AIReviewFindings {review} />{/if}
	</section>

	<section class="grid gap-3 rounded-lg border p-4" aria-labelledby="usage-heading">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 id="usage-heading" class="text-lg font-semibold">Penggunaan AI</h2>
			<div class="flex gap-2">
				<label class="sr-only" for="ai-usage-days">Periode UTC</label>
				<Select.Root
					type="single"
					items={usagePeriodItems}
					value={String(days)}
					onValueChange={(value) => {
						days = Number(value);
						void refreshUsage();
					}}
				>
					<Select.Trigger id="ai-usage-days" class="h-9">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each usagePeriodItems as { value, label } (value)}
							<Select.Item {value} {label}>{label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
				<Button variant="outline" size="sm" onclick={() => void refreshUsage()}>Muat ulang</Button>
			</div>
		</div>
		<p class="text-sm text-muted-foreground">
			Total aplikasi per modul dan model. Biaya berdasarkan estimasi aplikasi, termasuk reservasi
			panggilan yang masih berjalan.
		</p>
		{#if usageError}<p role="alert" class="text-destructive">{usageError}</p>{/if}
		<div class="overflow-x-auto">
			<table class="w-full text-left text-sm">
				<thead>
					<tr>
						<th class="px-2 py-1">Modul</th>
						<th class="px-2 py-1">Model</th>
						<th class="px-2 py-1">Panggilan</th>
						<th class="px-2 py-1">Parsial / gagal / proses</th>
						<th class="px-2 py-1">Item valid</th>
						<th class="px-2 py-1">Token masuk / keluar</th>
						<th class="px-2 py-1">Estimasi biaya</th>
					</tr>
				</thead>
				<tbody>
					{#each usage as row (`${row.feature}:${row.model}`)}
						<tr class="border-t">
							<td class="p-2">{features[row.feature as keyof typeof features] ?? row.feature}</td>
							<td class="p-2">{row.model}</td>
							<td class="p-2">{row.attempts}</td>
							<td class="p-2">{row.partial} / {row.failed} / {row.pending}</td>
							<td class="p-2">{row.valid_count}</td>
							<td class="p-2">{row.input_tokens} / {row.output_tokens}</td>
							<td class="p-2">{currency.format(row.cost_microusd / 1_000_000)}</td>
						</tr>
					{:else}
						<tr><td class="p-2" colspan="7">Belum ada pemakaian pada periode ini.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
</div>
