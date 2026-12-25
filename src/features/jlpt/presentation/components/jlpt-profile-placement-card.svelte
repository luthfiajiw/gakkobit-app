<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { PlacementStatusData } from '../../domain/entities/jlpt-placement.entity';
	import { formatAttemptDate } from '../models/jlpt-exam.model';
	import { formatCooldownRemaining } from '../models/jlpt-placement.model';
	import { Clock, Compass, FileText, Play } from '@lucide/svelte';

	interface Props {
		placementLevel?: string | null;
		placementCompletedAt?: string | null;
		status: PlacementStatusData | null;
	}

	let { placementLevel = null, placementCompletedAt = null, status }: Props = $props();

	const effectiveLevel = $derived(status?.placement_level ?? placementLevel ?? null);
	const effectiveCompletedAt = $derived(
		status?.placement_completed_at ?? placementCompletedAt ?? null
	);
	const inCooldown = $derived(
		Boolean(
			status &&
			!status.can_start &&
			!status.in_progress_attempt_id &&
			status.cooldown_remaining_seconds > 0
		)
	);
</script>

<Card.Root data-profile-placement-card>
	<Card.Header class="pb-3">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<Card.Title class="flex items-center gap-2 text-base">
				<Compass class="size-4 text-primary-ink" aria-hidden="true" />
				Level Saat Ini (Placement Test)
			</Card.Title>
			{#if effectiveLevel}
				<Badge variant="default" class="text-xs font-bold">{effectiveLevel}</Badge>
			{:else}
				<Badge variant="outline" class="text-xs">Belum diukur</Badge>
			{/if}
		</div>
	</Card.Header>
	<Card.Content class="space-y-4">
		{#if effectiveLevel}
			<p class="text-xs text-muted-foreground">
				Hasil Placement Test terakhir Anda menempatkan kemampuan saat ini di level
				<strong class="text-foreground">{effectiveLevel}</strong>
				{#if effectiveCompletedAt}
					(selesai {formatAttemptDate(effectiveCompletedAt)})
				{/if}.
			</p>
		{:else}
			<p class="text-xs text-muted-foreground">
				Ikuti Placement Test gratis (±15–25 menit) untuk mengetahui level bahasa Jepang Anda saat
				ini dan mendapatkan rekomendasi kursus.
			</p>
		{/if}

		<div class="flex flex-wrap items-center gap-2">
			{#if status?.in_progress_attempt_id}
				<Button size="sm" href={resolve('/jlpt/placement')} class="gap-1.5">
					<Play class="size-3.5" />
					Lanjutkan Placement Test
				</Button>
			{:else if inCooldown && status}
				<Button size="sm" disabled class="gap-1.5">
					<Clock class="size-3.5" />
					Ulangi dalam {formatCooldownRemaining(status.cooldown_remaining_seconds)}
				</Button>
			{:else}
				<Button size="sm" href={resolve('/jlpt/placement')} class="gap-1.5">
					<Play class="size-3.5" />
					{effectiveLevel ? 'Ulangi Placement Test' : 'Ambil Placement Test (Gratis)'}
				</Button>
			{/if}

			{#if status?.latest_completed_attempt_id}
				<Button
					size="sm"
					variant="outline"
					href={resolve(
						`/jlpt/placement/results/${status.latest_completed_attempt_id}` as Pathname
					)}
					class="gap-1.5"
				>
					<FileText class="size-3.5" />
					Lihat Hasil Terakhir
				</Button>
			{/if}
		</div>
	</Card.Content>
</Card.Root>
