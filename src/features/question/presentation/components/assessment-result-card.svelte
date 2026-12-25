<script lang="ts">
	import type { Pathname } from '$app/types';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { learningPathRepository } from '$dependencies/belajar.dependency';
	import type { PathNode } from '$features/belajar/domain/entities/belajar-path.entity';
	import { labels, pathActivities } from '$features/belajar/presentation/models/belajar-path.model';
	import type { AttemptResult } from '$features/question/domain/entities/question.entity';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { cn } from '$lib/utils.js';
	import { CircleExclamationPoint as CircleAlertIcon, TrophyIcon } from '@lucide/svelte';

	interface Props {
		result: AttemptResult;
		assessmentLabel: string;
		backHref: string;
		courseId?: string | null;
		lockedPractice?: PathNode[];
	}

	let { result, assessmentLabel, backHref, courseId, lockedPractice = [] }: Props = $props();
	let correctAnswerCount = $derived(result.answers.filter((answer) => answer.is_correct).length);
	let unlocked = $state<PathNode[]>([]);
	let dialog: HTMLDialogElement;
	$effect(() => {
		if (
			!courseId ||
			!lockedPractice.length ||
			(result.lesson_status !== 'completed' && result.module_status !== 'completed')
		)
			return;
		const ids = new Set(lockedPractice.map((practice) => practice.id));
		let current = true;
		void learningPathRepository
			.path(courseId)
			.then((path) => {
				if (current)
					unlocked = pathActivities(path).filter(
						(node) => ids.has(node.id) && node.prerequisite.is_completed
					);
			})
			.catch(() => null);
		return () => {
			current = false;
		};
	});
	$effect(() => {
		if (unlocked.length && !dialog.open) dialog.showModal();
	});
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
		<p class="mt-3 text-sm font-bold tracking-widest text-dusk-500 uppercase">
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
		{#if unlocked.length}<Button class="mt-3" variant="outline" onclick={() => dialog.showModal()}>
				Lihat latihan yang terbuka
			</Button>{/if}
	</div>
</Card.Root>

<dialog
	bind:this={dialog}
	aria-labelledby="assessment-unlocks-title"
	class="m-auto max-h-[90vh] w-[min(92vw,26rem)] space-y-3 rounded-2xl border bg-background p-5 text-foreground backdrop:bg-black/45"
>
	<h3 id="assessment-unlocks-title" class="font-bold">
		{result.module_status === 'completed' ? 'Modul selesai!' : 'Materi selesai!'}
		{unlocked.length} latihan baru terbuka
	</h3>
	<ul class="grid gap-2">
		{#each unlocked as node (node.id)}
			<li>
				<Button
					class="h-auto w-full justify-start whitespace-normal"
					variant="outline"
					href={resolve(`/belajar?course=${courseId}&latihan=${node.id}` as Pathname)}
				>
					{labels[node.type]} · {node.title}
				</Button>
			</li>
		{/each}
	</ul>
	<div class="flex flex-wrap gap-2">
		<Button variant="outline" href={resolve(`/belajar?course=${courseId}` as Pathname)}>
			Buka Jalur Belajar
		</Button>
		<Button onclick={() => dialog.close()}>Kembali ke hasil</Button>
	</div>
</dialog>
