<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Progress } from '$lib/components/ui/progress';
	import { cn } from '$lib/utils';
	import { ArrowRightIcon, TrendingUpIcon } from '@lucide/svelte';

	interface Props {
		class?: string;
		continueHref?: string | null;
	}

	let { class: className = '', continueHref = null }: Props = $props();
</script>

<Card.Root class={cn('h-full w-full justify-between gap-2 py-5', className)}>
	<Card.Header>
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-2.5">
				<span
					class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-100/80 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
				>
					<TrendingUpIcon class="size-4" aria-hidden="true" />
				</span>
				<Card.Title class="text-base font-bold sm:text-lg">Progress Belajarmu</Card.Title>
			</div>
			<Badge
				variant="outline"
				class="h-auto border-amber-300 bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 tabular-nums dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
			>
				33%
			</Badge>
		</div>
	</Card.Header>

	<Card.Content class="flex flex-1 flex-col justify-center">
		<div class="flex flex-col gap-2.5 rounded-xl border border-border/60 bg-secondary/60 p-3.5">
			<div class="flex items-center justify-between gap-2">
				<span class="text-xs text-muted-foreground">Kursus saat ini:</span>
				<span class="text-xs font-semibold text-primary-ink tabular-nums">18 / 54 materi</span>
			</div>
			<div class="flex items-baseline justify-between gap-2">
				<span class="text-lg font-bold tracking-tight text-foreground">JLPT N5</span>
				<span class="font-mono text-sm font-bold text-primary-ink tabular-nums">33%</span>
			</div>
			<Progress value={33} class="h-2 bg-background" aria-label="Progress belajar 33%" />
		</div>
	</Card.Content>

	<Card.Footer class="pb-5">
		<Button
			href={continueHref ?? undefined}
			type={continueHref ? undefined : 'button'}
			class="w-full"
		>
			Lanjut Belajar
			<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
		</Button>
	</Card.Footer>
</Card.Root>
