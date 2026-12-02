<script lang="ts">
	import type { Pathname } from '$app/types';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import type { AttemptResult } from '$features/question/domain/entities/question.entity';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { cn } from '$lib/utils.js';
	import { CircleAlertIcon, TrophyIcon } from 'lucide-svelte';

	interface Props {
		result: AttemptResult;
		assessmentLabel: string;
		backHref: string;
	}

	let { result, assessmentLabel, backHref }: Props = $props();
	let correctAnswerCount = $derived(result.answers.filter((answer) => answer.is_correct).length);
</script>

<Card.Root class="min-h-0 px-(--card-spacing)">
	<div class="flex flex-col items-center justify-center py-4 text-center">
		<div
			class={cn(
				'flex size-16 items-center justify-center rounded-full',
				result.is_passed ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'
			)}
		>
			{#if result.is_passed}
				<TrophyIcon class="size-9" />
			{:else}
				<CircleAlertIcon class="size-9" />
			{/if}
		</div>
		<Badge
			class={cn(
				'mt-5',
				result.is_passed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
			)}
		>
			{result.is_passed ? 'Lulus' : 'Belum lulus'}
		</Badge>
		<p class="mt-3 text-sm font-bold tracking-widest text-kelp-500 uppercase">
			Hasil {assessmentLabel}
		</p>
		<h2 class="mt-1 text-4xl font-extrabold text-card-foreground">Nilai {result.score}</h2>
		<p class="mt-2 text-sm text-muted-foreground">
			{correctAnswerCount} dari {result.answers.length} jawaban benar
		</p>

		<div class="mt-6 grid w-full max-w-2xl gap-3 sm:grid-cols-3">
			<div class="rounded-xl bg-muted p-4">
				<p class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Poin</p>
				<p class="mt-1 text-lg font-extrabold text-card-foreground">
					{result.earned_points}/{result.total_points}
				</p>
			</div>
			<div class="rounded-xl bg-muted p-4">
				<p class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">KKM</p>
				<p class="mt-1 text-lg font-extrabold text-card-foreground">{result.passing_score}</p>
			</div>
			<div class="rounded-xl bg-muted p-4">
				<p class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Status</p>
				<p
					class={cn(
						'mt-1 text-lg font-extrabold',
						result.is_passed
							? 'text-emerald-600 dark:text-emerald-400'
							: 'text-amber-600 dark:text-amber-400'
					)}
				>
					{result.is_passed ? 'Lulus' : 'Belum lulus'}
				</p>
			</div>
		</div>

		<Button type="button" onclick={() => goto(resolve(backHref as Pathname))} class="mt-6">
			Kembali ke materi
		</Button>
	</div>
</Card.Root>
