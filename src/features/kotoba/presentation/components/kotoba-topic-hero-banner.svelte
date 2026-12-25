<script lang="ts">
	import {
		BookPlusIcon,
		CircleCheck as CheckCircle2Icon,
		LayersIcon,
		LoaderCircleIcon,
		PlayIcon,
		RotateCcwIcon
	} from '@lucide/svelte';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import type { SrsTopicEnrollmentStatus } from '$features/srs/domain/entities/srs.entity';
	import type { KotobaTopicDetail } from '$features/kotoba/domain/entities/kotoba.entity';
	import kanjiIcon from '$lib/assets/icons/kanji.svg';

	let {
		topic,
		playDisabled,
		onPlayAll,
		srsStatus = null,
		enrolling = false,
		resetting = false,
		onEnroll,
		onRequestReset
	}: {
		topic: KotobaTopicDetail;
		playDisabled: boolean;
		onPlayAll: () => void;
		srsStatus?: SrsTopicEnrollmentStatus | null;
		enrolling?: boolean;
		resetting?: boolean;
		onEnroll?: () => void;
		onRequestReset?: () => void;
	} = $props();

	const isEnrolled = $derived(Boolean(srsStatus?.enrolled));
</script>

<Card.Root
	class="w-full justify-between bg-transparent"
	style={topic.coverUrl
		? `background-image: url(${JSON.stringify(topic.coverUrl)}); background-size: cover; background-position: right; background-repeat: no-repeat;`
		: undefined}
>
	<Card.Content class="flex flex-col justify-between gap-6 sm:min-h-40 sm:flex-row sm:items-end">
		<div class="flex flex-col items-start gap-4">
			<Badge class="px-3 py-3 text-sm">{topic.level}</Badge>
			<h1 class="text-2xl leading-snug font-bold tracking-tight lg:text-3xl lg:leading-tight">
				{topic.title}
			</h1>
			<p class="max-w-xl text-sm leading-relaxed text-muted-foreground">
				{topic.description}
			</p>
			<div class="flex flex-wrap items-center gap-2.5">
				<Badge variant="secondary" class="border-primary bg-white px-3 py-3 text-sm dark:bg-card">
					<span
						aria-hidden="true"
						class="mr-1 size-4 shrink-0 bg-primary mask-contain mask-center mask-no-repeat group-data-[collapsible=icon]:mr-0"
						style:mask-image={`url(${JSON.stringify(kanjiIcon)})`}
					></span>
					{topic.vocabulary.length} Kotoba
				</Badge>

				{#if isEnrolled && srsStatus}
					<Badge
						variant="outline"
						class="gap-1.5 border-emerald-300 bg-emerald-50/95 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
					>
						<CheckCircle2Icon class="size-3.5 shrink-0" aria-hidden="true" />
						{srsStatus.mastered_cards}/{srsStatus.total_cards} dikuasai · {srsStatus.due_cards} jatuh
						tempo
					</Badge>
				{/if}
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2.5 self-start sm:justify-end sm:self-end">
			{#if topic.id}
				{#if isEnrolled}
					<Button href="/review" class="gap-2">
						<LayersIcon class="size-4" aria-hidden="true" />
						Mulai Review
					</Button>
					{#if onRequestReset}
						<Button
							type="button"
							variant="outline"
							disabled={resetting}
							onclick={onRequestReset}
							class="gap-1.5 border-destructive/30 bg-background/90 text-destructive hover:bg-destructive/10 hover:text-destructive"
						>
							{#if resetting}
								<LoaderCircleIcon class="size-4 animate-spin" aria-hidden="true" />
							{:else}
								<RotateCcwIcon class="size-4" aria-hidden="true" />
							{/if}
							Reset Progres Topik
						</Button>
					{/if}
				{:else if onEnroll}
					<Button
						type="button"
						disabled={enrolling || topic.vocabulary.length === 0}
						onclick={onEnroll}
						class="gap-2"
					>
						{#if enrolling}
							<LoaderCircleIcon class="size-4 animate-spin" aria-hidden="true" />
							Mendaftarkan…
						{:else}
							<BookPlusIcon class="size-4" aria-hidden="true" />
							Pelajari Topik Ini
						{/if}
					</Button>
				{/if}
			{/if}

			<Button
				variant={topic.id ? 'outline' : 'default'}
				class={topic.id ? 'bg-background/90' : undefined}
				disabled={playDisabled}
				onclick={onPlayAll}
			>
				<PlayIcon data-icon="inline-start" class="fill-current" aria-hidden="true" />
				Putar Semua
			</Button>
		</div>
	</Card.Content>
</Card.Root>
