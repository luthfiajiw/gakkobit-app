<script lang="ts">
	import { practiceCourse, withPracticeCourse } from '$lib/navigation/practice-library';
	import BackLink from '$lib/components/back-link.svelte';
	import { onMount, untrack } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { getKotobaTopicDetailUseCase } from '$dependencies/kotoba.dependency';
	import {
	enrollSrsTopicUseCase,
	resetSrsTopicUseCase
} from '$dependencies/srs.dependency';
	import type { SrsTopicEnrollmentStatus } from '$features/srs/domain/entities/srs.entity';
	import { tryGetSrsSummaryContext } from '$features/srs/presentation/contexts/srs-summary-context.svelte';
	import JapaneseSpeechControls from '$lib/components/japanese-speech-controls.svelte';
	import { JapaneseSpeechPlayer } from '$lib/japanese-speech';
	import { HttpError } from '$lib/http/http-error';
	import { mediaNeedsRefresh, topicDetail } from '../models/kotoba-api.model';
	import { resolveKotobaListBackHref } from '../models/kotoba-navigation.model';
	import { KotobaPlayer } from '../kotoba-player';
	import {
		buildKotobaPlaySearch,
		filterKotobaVocabulary,
		kotobaSortOptions,
		type KotobaSortOption
	} from '../models/kotoba-vocabulary.model';
	import {
		CircleExclamationPoint as AlertCircleIcon,
		ArrowDownWideNarrowIcon,
		ArrowLeftIcon,
		CircleCheck as CheckCircle2Icon,
		ChevronDownIcon,
		LoaderCircleIcon,
		SearchIcon
	} from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { Input } from '$lib/components/ui/input';
	import {
		kotobaTypes,
		kotobaTypeLabels,
		type KotobaTopicDetail,
		type KotobaType,
		type KotobaVocabulary
	} from '$features/kotoba/domain/entities/kotoba.entity';
	import KotobaTopicHeroBanner from '../components/kotoba-topic-hero-banner.svelte';
	import KotobaVocabularyCard from '../components/kotoba-vocabulary-card.svelte';
	import PronunciationPracticeDialog, {
		type SpeakingPracticeTarget
	} from '$features/speaking/presentation/components/pronunciation-practice-dialog.svelte';
	import {
		kotobaExampleItemKey,
		kotobaWordItemKey
	} from '$features/speaking/domain/entities/speaking.entity';

	let {
		topic: initial,
		srsStatus: initialSrsStatus = null
	}: {
		topic: KotobaTopicDetail;
		srsStatus?: SrsTopicEnrollmentStatus | null;
	} = $props();
	const srsSummaryContext = tryGetSrsSummaryContext();
	let topic = $state(untrack(() => initial));
	let srsStatus = $state<SrsTopicEnrollmentStatus | null>(untrack(() => initialSrsStatus));
	let isEnrolling = $state(false);
	let isResetting = $state(false);
	let resetDialogOpen = $state(false);
	let srsNotice = $state<{
		type: 'success' | 'error';
		message: string;
		showReviewCta?: boolean;
	} | null>(null);
	let activeType = $state<KotobaType | 'Semua'>('Semua');
	let search = $state('');
	let sort = $state<KotobaSortOption>('default');
	let playingId = $state<string | null>(null);
	let loadingId = $state<string | null>(null);
	let playingExampleId = $state<string | null>(null);
	let loadingExampleId = $state<string | null>(null);
	let activeExampleId: string | null = null;
	let isStartingExample = false;
	let speechMessage = $state('');
	let player: KotobaPlayer | undefined;
	let examplePlayer: JapaneseSpeechPlayer | undefined;
	let disposed = false;
	let refreshing: Promise<void> | null = null;
	let practiceOpen = $state(false);
	let practiceTarget = $state<SpeakingPracticeTarget | null>(null);
	const currentPracticeCourse = $derived(practiceCourse());
	let backHref = $state(
		untrack(() => withPracticeCourse(resolve('/kotoba'), practiceCourse()))
	);
	let useSavedBackHref = $state(untrack(() => Boolean(practiceCourse())));

	afterNavigate(({ from }) => {
		const course = practiceCourse();
		if (course) {
			backHref = resolveKotobaListBackHref(resolve('/kotoba'), course);
			useSavedBackHref = true;
			return;
		}
		if (
			from?.url.pathname === resolve('/kotoba') ||
			(topic.id && from?.url.pathname === `/kotoba/${topic.id}/play`)
		) {
			backHref = resolveKotobaListBackHref(resolve('/kotoba'), null);
			useSavedBackHref = true;
		}
	});

	function openPracticeWord(word: KotobaVocabulary): void {
		stopPlayback();
		practiceTarget = {
			sourceType: 'kotoba',
			itemKey: kotobaWordItemKey(word.id),
			level: topic.level,
			referenceText: word.kanji.trim() || word.hiragana.trim(),
			furigana: word.furigana,
			translationId: word.translation
		};
		practiceOpen = true;
	}

	function openPracticeExample(word: KotobaVocabulary): void {
		const sentence = word.example.japanese.trim();
		if (!sentence) return;
		stopPlayback();
		practiceTarget = {
			sourceType: 'kotoba',
			itemKey: kotobaExampleItemKey(word.id),
			level: topic.level,
			referenceText: sentence,
			translationId: word.example.indonesian
		};
		practiceOpen = true;
	}

	const sortOptions = kotobaSortOptions;
	const sortLabel = $derived(sortOptions.find((option) => option.value === sort)?.label);
	const typeFilters = $derived([
		{ type: 'Semua' as const, label: 'Semua', count: topic.vocabulary.length },
		...kotobaTypes
			.map((type) => ({
				type,
				label: kotobaTypeLabels[type],
				count: topic.vocabulary.filter((word) => word.type === type).length
			}))
			// Hide empty types, but keep the active one so the user can see what is selected.
			.filter((filter) => filter.count > 0 || filter.type === activeType)
	]);
	const filteredVocabulary = $derived(
		filterKotobaVocabulary(topic.vocabulary, {
			type: activeType,
			search,
			sort
		})
	);

	function stopPlayback(): void {
		player?.stop();
		examplePlayer?.stop();
	}

	function playVocabulary(words: KotobaVocabulary[]): void {
		void player?.play(words.map((word) => word.id));
	}

	function playExample(word: KotobaVocabulary): void {
		const sentence = word.example.japanese.trim();
		if (!sentence || !examplePlayer) return;
		if (playingExampleId === word.id || loadingExampleId === word.id) {
			stopPlayback();
			return;
		}
		stopPlayback();
		speechMessage = '';
		activeExampleId = word.id;
		isStartingExample = true;
		let outcomePromise: ReturnType<JapaneseSpeechPlayer['play']>;
		try {
			outcomePromise = examplePlayer.play(sentence);
		} finally {
			isStartingExample = false;
		}
		void outcomePromise.then((outcome) => {
			if (
				!disposed &&
				outcome === 'blocked' &&
				activeExampleId === null &&
				playingId === null &&
				loadingId === null
			) {
				speechMessage =
					'Pemutaran otomatis diblokir oleh browser. Klik tombol dengarkan untuk memutar.';
			}
		});
	}

	function handlePlayAll(): void {
		if (!topic.id || filteredVocabulary.length === 0) return;
		stopPlayback();
		const query = buildKotobaPlaySearch({
			type: activeType,
			search,
			sort
		});
		void goto(resolve(withPracticeCourse(`/kotoba/${topic.id}/play${query}`) as Pathname));
	}

	async function handleEnrollTopic(): Promise<void> {
		if (!topic.id || isEnrolling) return;
		isEnrolling = true;
		srsNotice = null;
		try {
			srsStatus = await enrollSrsTopicUseCase.exec(topic.id);
			srsNotice = {
				type: 'success',
				message: 'Topik berhasil ditambahkan ke jadwal review SRS Anda.',
				showReviewCta: true
			};
			void srsSummaryContext?.refresh();
		} catch (cause) {
			srsNotice = {
				type: 'error',
				message:
					cause instanceof HttpError
						? cause.message
						: 'Gagal mendaftarkan topik ke SRS. Silakan coba lagi.'
			};
		} finally {
			isEnrolling = false;
		}
	}

	async function handleConfirmResetTopic(): Promise<void> {
		if (!topic.id || isResetting) return;
		isResetting = true;
		srsNotice = null;
		try {
			await resetSrsTopicUseCase.exec(topic.id);
			srsStatus = {
				topic_id: topic.id,
				enrolled: false,
				enrolled_at: null,
				total_cards: topic.vocabulary.length,
				new_cards: 0,
				learning_cards: 0,
				review_cards: 0,
				mastered_cards: 0,
				due_cards: 0
			};
			resetDialogOpen = false;
			srsNotice = {
				type: 'success',
				message: 'Progres SRS topik ini berhasil direset.'
			};
			void srsSummaryContext?.refresh();
		} catch (cause) {
			srsNotice = {
				type: 'error',
				message:
					cause instanceof HttpError
						? cause.message
						: 'Gagal mereset progres topik. Silakan coba lagi.'
			};
		} finally {
			isResetting = false;
		}
	}

	async function refreshCoverMedia(): Promise<void> {
		if (!topic.id || !topic.coverUrl || !mediaNeedsRefresh(topic.mediaExpiresAt)) return;
		if (!refreshing) {
			refreshing = getKotobaTopicDetailUseCase
				.exec(topic.id, false)
				.then((record) => {
					if (!disposed) topic = topicDetail(record);
				})
				.finally(() => {
					refreshing = null;
				});
		}
		await refreshing;
	}

	onMount(() => {
		disposed = false;
		if (currentPracticeCourse) {
			backHref = resolveKotobaListBackHref(resolve('/kotoba'), currentPracticeCourse);
			useSavedBackHref = true;
		}
		player = new KotobaPlayer(
			(state) => {
				playingId = state.playingId;
				loadingId = state.loadingId;
				speechMessage = state.message;
			},
			(id) => topic.vocabulary.find((word) => word.id === id)
		);

		examplePlayer = new JapaneseSpeechPlayer({
			onStateChange: (state) => {
				if (state === 'loading') {
					loadingExampleId = activeExampleId;
					playingExampleId = null;
				} else if (state === 'playing') {
					loadingExampleId = null;
					playingExampleId = activeExampleId;
				} else {
					loadingExampleId = null;
					playingExampleId = null;
					if (!isStartingExample) activeExampleId = null;
				}
			},
			onError: (message) => {
				speechMessage = message;
			}
		});

		function refreshCover() {
			void refreshCoverMedia().catch(() => {});
		}
		const timer = window.setInterval(refreshCover, 60_000);
		window.addEventListener('focus', refreshCover);

		return () => {
			disposed = true;
			window.clearInterval(timer);
			window.removeEventListener('focus', refreshCover);
			player?.destroy();
			examplePlayer?.destroy();
		};
	});
</script>

<div class="flex min-w-0 flex-col gap-6 p-4 pb-8 sm:p-6 sm:pb-10">
	{#if useSavedBackHref}
		<BackLink href={backHref} label="Kembali ke daftar Kotoba" />
	{:else}
		<Button
			variant="outline"
			size="icon"
			type="button"
			aria-label="Kembali"
			onclick={() => window.history.back()}
		>
			<ArrowLeftIcon />
		</Button>
	{/if}

	<KotobaTopicHeroBanner
		{topic}
		{srsStatus}
		enrolling={isEnrolling}
		resetting={isResetting}
		playDisabled={!topic.id || filteredVocabulary.length === 0}
		onPlayAll={handlePlayAll}
		onEnroll={() => void handleEnrollTopic()}
		onRequestReset={() => (resetDialogOpen = true)}
	/>

	{#if srsNotice}
		<div
			class={srsNotice.type === 'success'
				? 'flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
				: 'flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive'}
			role={srsNotice.type === 'error' ? 'alert' : 'status'}
		>
			<div class="flex items-center gap-2.5">
				{#if srsNotice.type === 'success'}
					<CheckCircle2Icon class="size-4 shrink-0" />
				{:else}
					<AlertCircleIcon class="size-4 shrink-0" />
				{/if}
				<span>{srsNotice.message}</span>
			</div>
			{#if srsNotice.showReviewCta}
				<Button href="/review" size="sm" variant="default">Mulai Review</Button>
			{/if}
		</div>
	{/if}

	<section aria-label="Daftar kosakata" class="flex min-w-0 flex-col gap-5">
		<div class="flex flex-col justify-between gap-4 2xl:flex-row 2xl:items-center">
			<div class="flex flex-wrap gap-2.5" role="group" aria-label="Filter jenis kosakata">
				{#each typeFilters as filter (filter.type)}
					<Button
						variant={activeType === filter.type ? 'default' : 'outline'}
						class="h-9 px-3 text-xs"
						aria-pressed={activeType === filter.type}
						aria-controls="kotoba-vocabulary"
						onclick={() => {
							stopPlayback();
							activeType = filter.type;
						}}
					>
						{filter.label} ({filter.count})
					</Button>
				{/each}
			</div>
			<div
				class="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center 2xl:shrink-0"
			>
				<JapaneseSpeechControls onChange={stopPlayback} />
				<div class="relative min-w-0 sm:max-w-sm sm:flex-1 2xl:w-56">
					<SearchIcon
						class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						type="search"
						bind:value={search}
						oninput={stopPlayback}
						aria-label="Cari kosakata"
						placeholder="Cari kosakata..."
						class="h-10 bg-card pl-9"
					/>
				</div>
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button
								variant="outline"
								data-flat
								class="self-start border-border text-xs sm:text-sm"
								{...props}
							>
								<ArrowDownWideNarrowIcon class="size-4" aria-hidden="true" />
								Urutkan: {sortLabel}
								<ChevronDownIcon class="size-3.5" aria-hidden="true" />
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="w-48">
						<DropdownMenu.RadioGroup bind:value={sort} onValueChange={stopPlayback}>
							{#each sortOptions as option (option.value)}
								<DropdownMenu.RadioItem value={option.value}>{option.label}</DropdownMenu.RadioItem>
							{/each}
						</DropdownMenu.RadioGroup>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</div>
		</div>

		{#if speechMessage}
			<p
				class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
				role="status"
			>
				{speechMessage}
			</p>
		{/if}

		<div id="kotoba-vocabulary" class="grid min-w-0 grid-cols-1 gap-5 pb-1 xl:grid-cols-2">
			{#each filteredVocabulary as vocabulary (vocabulary.id)}
				<KotobaVocabularyCard
					{vocabulary}
					number={topic.vocabulary.indexOf(vocabulary) + 1}
					isPlaying={playingId === vocabulary.id}
					isLoading={loadingId === vocabulary.id}
					onPlay={() =>
						playingId === vocabulary.id || loadingId === vocabulary.id
							? stopPlayback()
							: playVocabulary([vocabulary])}
					isExamplePlaying={playingExampleId === vocabulary.id}
					isExampleLoading={loadingExampleId === vocabulary.id}
					onPlayExample={() => playExample(vocabulary)}
					onPracticeWord={() => openPracticeWord(vocabulary)}
					onPracticeExample={() => openPracticeExample(vocabulary)}
				/>
			{:else}
				<div
					class="flex flex-col items-center rounded-2xl border border-dashed px-6 py-14 text-center xl:col-span-2"
					role="status"
				>
					<SearchIcon class="mb-4 size-8 text-muted-foreground" aria-hidden="true" />
					<h2 class="text-base font-semibold">Kosakata tidak ditemukan</h2>
					<p class="mt-2 text-sm leading-relaxed text-muted-foreground">
						Coba kata kunci atau jenis kata lain untuk melihat kosakata.
					</p>
					<Button
						variant="outline"
						class="mt-5"
						onclick={() => {
							search = '';
							activeType = 'Semua';
						}}
					>
						Reset filter
					</Button>
				</div>
			{/each}
		</div>
		<p class="text-xs text-muted-foreground" role="status" aria-live="polite">
			Menampilkan {filteredVocabulary.length} dari {topic.vocabulary.length} kosakata.
		</p>
	</section>
</div>

<Dialog.Root bind:open={resetDialogOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Reset Progres Topik?</Dialog.Title>
			<Dialog.Description>
				Seluruh jadwal dan progres review SRS untuk topik <strong>{topic.title}</strong>
				akan dihapus. Anda dapat mendaftarkan ulang topik ini kapan saja untuk memulai dari awal.
			</Dialog.Description>
		</Dialog.Header>
		<Dialog.Footer class="gap-2 sm:justify-end">
			<Button
				type="button"
				variant="outline"
				disabled={isResetting}
				onclick={() => (resetDialogOpen = false)}
			>
				Batal
			</Button>
			<Button
				type="button"
				variant="destructive"
				disabled={isResetting}
				onclick={() => void handleConfirmResetTopic()}
				class="gap-2"
			>
				{#if isResetting}
					<LoaderCircleIcon class="size-4 animate-spin" />
					Mereset…
				{:else}
					Ya, Reset Progres
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<PronunciationPracticeDialog bind:open={practiceOpen} target={practiceTarget} />
