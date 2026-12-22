<script lang="ts">
	import { Progress } from '$lib/components/ui/progress';
	import type { AccountLevel } from '../../domain/entities/activity.entity';
	let { level }: { level: AccountLevel } = $props();
</script>

<section class="w-full space-y-1.5 text-sm">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<strong class="rounded-full bg-primary px-3 py-1 text-primary-foreground">
			Level {level.level}
		</strong>
		<span class="tabular-nums">{level.current_xp} / {level.required_xp} XP</span>
	</div>
	<Progress
		class="h-3"
		aria-label="Progres level akun"
		max={Math.max(1, level.required_xp)}
		value={Math.max(0, Math.min(level.current_xp, Math.max(1, level.required_xp)))}
	/>
	<p class="text-xs text-muted-foreground">
		{level.remaining_xp} XP lagi menuju Level {level.level + 1}
	</p>
</section>
