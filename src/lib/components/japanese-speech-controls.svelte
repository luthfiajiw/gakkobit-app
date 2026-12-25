<script lang="ts">
	import { onMount } from 'svelte';
	import { GaugeIcon, Volume2Icon } from '@lucide/svelte';
	import {
		JAPANESE_SPEECH_RATES,
		JAPANESE_SPEECH_VOICES,
		japaneseSpeechPreferences,
		type JapaneseSpeechPreferences,
		type JapaneseSpeechRate,
		type JapaneseSpeechVoice
	} from '$lib/japanese-speech';
	import { cn } from '$lib/utils';

	interface Props {
		class?: string;
		onChange?: (preferences: JapaneseSpeechPreferences) => void;
	}

	let { class: className, onChange }: Props = $props();

	onMount(() => {
		japaneseSpeechPreferences.hydrate();
	});

	function selectVoice(voice: JapaneseSpeechVoice): void {
		if ($japaneseSpeechPreferences.voice === voice) return;
		const next = japaneseSpeechPreferences.setVoice(voice);
		onChange?.(next);
	}

	function selectRate(rate: JapaneseSpeechRate): void {
		if ($japaneseSpeechPreferences.rate === rate) return;
		const next = japaneseSpeechPreferences.setRate(rate);
		onChange?.(next);
	}
</script>

<div class={cn('flex flex-wrap items-center gap-2', className)}>
	<div
		class="inline-flex items-center rounded-lg border border-border bg-muted/50 p-0.5"
		role="group"
		aria-label="Pilih suara pelafalan bahasa Jepang"
	>
		<span class="flex items-center px-1.5 text-muted-foreground" aria-hidden="true">
			<Volume2Icon class="size-3.5" />
		</span>
		{#each JAPANESE_SPEECH_VOICES as option (option.value)}
			{@const active = $japaneseSpeechPreferences.voice === option.value}
			<button
				type="button"
				aria-pressed={active}
				onclick={() => selectVoice(option.value)}
				class={cn(
					'rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					active
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'
				)}
			>
				{option.label}
			</button>
		{/each}
	</div>

	<div
		class="inline-flex items-center rounded-lg border border-border bg-muted/50 p-0.5"
		role="group"
		aria-label="Pilih kecepatan bicara bahasa Jepang"
	>
		<span class="flex items-center px-1.5 text-muted-foreground" aria-hidden="true">
			<GaugeIcon class="size-3.5" />
		</span>
		{#each JAPANESE_SPEECH_RATES as option (option.value)}
			{@const active = $japaneseSpeechPreferences.rate === option.value}
			<button
				type="button"
				aria-pressed={active}
				onclick={() => selectRate(option.value)}
				class={cn(
					'rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					active
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'
				)}
			>
				{option.label}
			</button>
		{/each}
	</div>
</div>
