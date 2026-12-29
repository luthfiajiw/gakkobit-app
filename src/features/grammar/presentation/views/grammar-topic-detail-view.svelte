<script lang="ts">
	import BackLink from '$lib/components/back-link.svelte';
	import { withPracticeCourse } from '$lib/navigation/practice-library';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import {
	enrollSrsUseCase
} from '$dependencies/srs.dependency';
	import { tryGetSrsSummaryContext } from '$features/srs/presentation/contexts/srs-summary-context.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { HttpError } from '$lib/http/http-error';
	import type { GrammarTopicDetail } from '../../domain/entities/grammar.entity';
	import {
		CircleExclamationPoint as AlertCircle,
		ArrowRight,
		BookText,
		CircleCheck as CheckCircle2,
		Layers,
		LoaderCircle
	} from '@lucide/svelte';

	interface Props {
		topic: GrammarTopicDetail;
	}

	let { topic: initialTopic }: Props = $props();

	const srsSummaryContext = tryGetSrsSummaryContext();
	let topic = $derived(initialTopic);
	let enrolling = $state(false);
	let enrollError = $state<string | null>(null);
	let enrollNotice = $state<string | null>(null);

	const backHref = $derived(
		`${resolve('/bunpou')}?level=${encodeURIComponent(topic.level)}` as ResolvedPathname
	);

	async function handleEnroll() {
		if (enrolling) return;
		enrolling = true;
		enrollError = null;
		enrollNotice = null;
		try {
			const status = await enrollSrsUseCase.exec({
				source_type: 'grammar_topic',
				source_id: topic.id
			});
			topic = {
				...topic,
				enrolled: status.enrolled,
				enrolled_at: status.enrolled_at,
				total_cards: status.total_cards,
				new_cards: status.new_cards,
				learning_cards: status.learning_cards,
				review_cards: status.review_cards,
				mastered_cards: status.mastered_cards,
				due_cards: status.due_cards
			};
			enrollNotice = `Bab ini berhasil didaftarkan ke antrean SRS (${status.total_cards} pola).`;
			void srsSummaryContext?.refresh();
		} catch (cause) {
			enrollError =
				cause instanceof HttpError ? cause.message : 'Gagal mendaftarkan bab ke SRS.';
		} finally {
			enrolling = false;
		}
	}
</script>

<div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<BackLink href={withPracticeCourse(backHref)} label="Kembali ke Daftar Bunpou" />

	<Card.Root>
		<Card.Content class="flex flex-col justify-between gap-5 p-6 md:flex-row md:items-center">
			<div class="space-y-2">
				<div class="flex flex-wrap items-center gap-2">
					<Badge variant="default" class="text-xs font-bold">{topic.level}</Badge>
					<Badge variant="secondary" class="text-xs">{topic.points.length} pola kalimat</Badge>
					{#if topic.enrolled}
						<Badge
							variant="outline"
							class="gap-1 border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
						>
							<CheckCircle2 class="size-3.5" />
							Terdaftar SRS
						</Badge>
					{/if}
				</div>
				<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{topic.title}</h1>
				{#if topic.description}
					<p class="max-w-2xl text-sm leading-relaxed text-muted-foreground">{topic.description}</p>
				{/if}
			</div>

			<div class="flex shrink-0 flex-wrap gap-2">
				{#if topic.enrolled}
					<Button href={resolve('/review')} class="gap-2">
						<Layers class="size-4" />
						Mulai Review SRS
						<ArrowRight class="size-4" />
					</Button>
				{:else}
					<Button
						type="button"
						disabled={enrolling || topic.points.length === 0}
						onclick={() => void handleEnroll()}
						class="gap-2"
					>
						{#if enrolling}
							<LoaderCircle class="size-4 animate-spin" />
							Mendaftarkan...
						{:else}
							<Layers class="size-4" />
							Daftar Bab ke SRS
						{/if}
					</Button>
				{/if}
			</div>
		</Card.Content>
	</Card.Root>

	{#if enrollError}
		<div
			class="flex items-center gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
			role="alert"
		>
			<AlertCircle class="size-5 shrink-0" />
			<span>{enrollError}</span>
		</div>
	{/if}

	{#if enrollNotice}
		<div
			class="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
			role="status"
		>
			<CheckCircle2 class="size-5 shrink-0" />
			<span>{enrollNotice}</span>
		</div>
	{/if}

	<section class="flex flex-col gap-3" aria-label="Daftar pola tata bahasa">
		{#if topic.points.length > 0}
			{#each topic.points as point, idx (point.id)}
				<a
					href={withPracticeCourse(resolve('/(protected)/bunpou/points/[id]', { id: point.id }))}
					class="group block focus-visible:outline-none"
				>
					<Card.Root
						class="transition-all group-hover:border-primary/40 group-hover:shadow-sm group-focus-visible:ring-2 group-focus-visible:ring-ring"
					>
						<Card.Content class="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
							<div class="space-y-1.5">
								<div class="flex flex-wrap items-baseline gap-2.5">
									<span class="font-mono text-xs font-semibold text-muted-foreground">
										#{idx + 1}
									</span>
									<h2 class="text-xl font-bold text-foreground" lang="ja">{point.pattern}</h2>
									<span class="text-sm font-semibold text-primary-ink">{point.meaning_short}</span>
								</div>
								{#if point.formula.length > 0}
									<p class="text-xs text-muted-foreground">
										{point.formula.join(' · ')}
									</p>
								{/if}
							</div>

							<div class="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
								<span>{point.example_count} contoh</span>
								<span class="inline-flex items-center gap-1 font-semibold text-primary-ink">
									Pelajari
									<ArrowRight class="size-4 transition-transform group-hover:translate-x-0.5" />
								</span>
							</div>
						</Card.Content>
					</Card.Root>
				</a>
			{/each}
		{:else}
			<div
				class="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-12 text-center"
				role="status"
			>
				<BookText class="mb-3 size-8 text-muted-foreground" />
				<p class="text-sm font-medium text-muted-foreground">
					Belum ada pola kalimat terpublikasi di bab ini.
				</p>
			</div>
		{/if}
	</section>
</div>
