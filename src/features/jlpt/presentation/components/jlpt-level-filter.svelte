<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { JLPT_LEVELS } from '../../domain/entities/jlpt.entity';

	let {
		selectedLevel,
		selectLevel
	}: {
		selectedLevel: string;
		selectLevel: (level: string) => void;
	} = $props();
</script>

<div
	role="group"
	aria-label="Filter level JLPT"
	class="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap"
>
	{#each ['all', ...JLPT_LEVELS] as level (level)}
		<Button
			size="sm"
			data-flat
			class="h-9 rounded-full px-2 sm:px-4"
			variant={selectedLevel === level ? 'default' : 'ghost'}
			aria-pressed={selectedLevel === level}
			onclick={() => selectLevel(level)}
		>
			{level === 'all' ? 'Semua Level' : `JLPT ${level}`}
		</Button>
	{/each}
</div>
