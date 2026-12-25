<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { SrsReviewSessionState } from '../models/srs-review-session.model';
	import {
		ArrowRight,
		CircleCheck as CheckCircle2,
		Flame,
		House,
		LoaderCircle,
		RotateCw,
		Zap
	} from '@lucide/svelte';

	interface Props {
		sessionState: SrsReviewSessionState;
		hasMoreCards: boolean;
		loadingNextBatch?: boolean;
		onContinue: () => void;
	}

	let { sessionState, hasMoreCards, loadingNextBatch = false, onContinue }: Props = $props();

	const completedCount = $derived(sessionState.completedUniqueIds.length);
	const accuracyPercent = $derived(
		sessionState.reviewedCount > 0
			? Math.round((sessionState.correctCount / sessionState.reviewedCount) * 100)
			: 100
	);
</script>

<Card.Root class="overflow-hidden">
	<Card.Content class="flex flex-col items-center gap-6 px-6 py-10 text-center sm:px-10">
		<div
			class="flex size-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
		>
			<CheckCircle2 class="size-9" />
		</div>

		<div class="space-y-1.5">
			<h2 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
				Sesi Review Selesai!
			</h2>
			<p class="text-sm text-muted-foreground">
				Otsukaresama deshita! Ingatan kosakata Anda semakin kuat setiap kali berlatih.
			</p>
		</div>

		<div class="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
			<div class="rounded-xl border bg-muted/40 p-3.5">
				<p class="text-xs text-muted-foreground">Kartu Selesai</p>
				<p class="mt-1 text-2xl font-extrabold text-foreground">{completedCount}</p>
			</div>
			<div class="rounded-xl border bg-muted/40 p-3.5">
				<p class="text-xs text-muted-foreground">Akurasi</p>
				<p class="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
					{accuracyPercent}%
				</p>
			</div>
			<div class="rounded-xl border bg-muted/40 p-3.5">
				<p class="text-xs text-muted-foreground">XP Sesi Ini</p>
				<p
					class="mt-1 inline-flex items-center gap-1 text-2xl font-extrabold text-amber-600 dark:text-amber-400"
				>
					<Zap class="size-5" />
					+{sessionState.xpEarned}
				</p>
			</div>
			<div class="rounded-xl border bg-muted/40 p-3.5">
				<p class="text-xs text-muted-foreground">Streak Saat Ini</p>
				<p
					class="mt-1 inline-flex items-center gap-1 text-2xl font-extrabold text-orange-600 dark:text-orange-400"
				>
					<Flame class="size-5" />
					{sessionState.currentStreak ?? 0}
				</p>
			</div>
		</div>

		{#if sessionState.todayXp !== null && sessionState.dailyXpGoal !== null}
			<p class="text-xs text-muted-foreground">
				Total XP hari ini: <strong class="font-semibold text-foreground">
					{sessionState.todayXp} / {sessionState.dailyXpGoal} XP
				</strong>
			</p>
		{/if}

		<div class="flex flex-wrap items-center justify-center gap-3 pt-2">
			{#if hasMoreCards}
				<Button type="button" onclick={onContinue} disabled={loadingNextBatch} class="gap-2">
					{#if loadingNextBatch}
						<LoaderCircle class="size-4 animate-spin" />
						Memuat Sesi Berikutnya…
					{:else}
						<RotateCw class="size-4" />
						Lanjut Review
						<ArrowRight class="size-4" />
					{/if}
				</Button>
			{/if}
			<Button href="/dashboard" variant={hasMoreCards ? 'outline' : 'default'} class="gap-2">
				<House class="size-4" />
				Kembali ke Dashboard
			</Button>
		</div>
	</Card.Content>
</Card.Root>
