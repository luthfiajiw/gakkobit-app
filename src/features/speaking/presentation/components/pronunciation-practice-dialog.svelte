<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import type {
		RecordSpeakingResultData,
		SpeakingFurigana,
		SpeakingSourceType
	} from '../../domain/entities/speaking.entity';
	import type { SpeakingRepository } from '../../domain/repositories/speaking.repository';
	import type { BrowserPronunciationAssessor } from '$lib/speaking/pronunciation-assessor';
	import PronunciationPracticePanel from './pronunciation-practice-panel.svelte';

	export interface SpeakingPracticeTarget {
		sourceType: SpeakingSourceType;
		itemKey: string;
		level?: string;
		referenceText: string;
		furigana?: SpeakingFurigana[];
		translationId?: string;
		audioUrl?: string;
	}

	interface Props {
		open: boolean;
		target: SpeakingPracticeTarget | null;
		repository?: SpeakingRepository;
		assessor?: BrowserPronunciationAssessor;
		onOpenChange?: (open: boolean) => void;
		onResultRecorded?: (data: RecordSpeakingResultData) => void;
	}

	let {
		open = $bindable(false),
		target,
		repository,
		assessor,
		onOpenChange,
		onResultRecorded
	}: Props = $props();
</script>

<Dialog.Root
	bind:open
	onOpenChange={(nextOpen) => {
		open = nextOpen;
		onOpenChange?.(nextOpen);
	}}
>
	<Dialog.Content class="max-h-[90vh] overflow-y-auto sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title>Latih Pelafalan (Shadowing)</Dialog.Title>
			<Dialog.Description>
				Dengarkan audio referensi, rekam suara Anda, lalu bandingkan skor akurasi, kelancaran, dan
				kelengkapan pelafalan.
			</Dialog.Description>
		</Dialog.Header>

		{#if target}
			{#key target.itemKey}
				<PronunciationPracticePanel
					sourceType={target.sourceType}
					itemKey={target.itemKey}
					level={target.level}
					referenceText={target.referenceText}
					furigana={target.furigana}
					translationId={target.translationId}
					audioUrl={target.audioUrl}
					{repository}
					{assessor}
					{onResultRecorded}
				/>
			{/key}
		{/if}
	</Dialog.Content>
</Dialog.Root>
