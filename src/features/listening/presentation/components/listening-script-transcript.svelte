<script lang="ts">
	import DOMPurify from 'isomorphic-dompurify';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { ListeningScriptTurn } from '../../domain/entities/listening.entity';
	import { getTurnDisplaySegments } from '../models/listening-player.model';
	import PronunciationPracticeDialog, {
		type SpeakingPracticeTarget
	} from '$features/speaking/presentation/components/pronunciation-practice-dialog.svelte';
	import { listeningTurnItemKey } from '$features/speaking/domain/entities/speaking.entity';
	import { Eye, EyeOff, MessageSquareText, Mic } from 'lucide-svelte';

	interface Props {
		script: ListeningScriptTurn[];
		explanationHtml?: string;
		defaultShowFurigana?: boolean;
		itemId?: string;
		level?: string;
		audioUrl?: string;
	}

	let {
		script,
		explanationHtml = '',
		defaultShowFurigana = true,
		itemId = '',
		level = '',
		audioUrl = ''
	}: Props = $props();

	let speakingOpen = $state(false);
	let speakingTarget = $state<SpeakingPracticeTarget | null>(null);

	function openTurnPractice(turnIdx: number, turn: ListeningScriptTurn) {
		if (!itemId || !turn.text.trim()) return;
		speakingTarget = {
			sourceType: 'listening',
			itemKey: listeningTurnItemKey(itemId, turnIdx),
			level,
			referenceText: turn.text.trim(),
			furigana: turn.furigana,
			audioUrl
		};
		speakingOpen = true;
	}

	let showFurigana = $derived(defaultShowFurigana);
	const hasAnyFurigana = $derived(
		script.some((turn) => turn.furigana?.some((seg) => Boolean(seg.reading)))
	);
	const sanitizedExplanation = $derived(
		explanationHtml.trim() ? DOMPurify.sanitize(explanationHtml) : ''
	);

	const SPEAKER_STYLES = [
		'border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-200',
		'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-200',
		'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200',
		'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
	] as const;

	function speakerBadgeClass(speaker: string): string {
		let hash = 0;
		for (let i = 0; i < speaker.length; i += 1) {
			hash = (hash * 31 + speaker.charCodeAt(i)) >>> 0;
		}
		return SPEAKER_STYLES[hash % SPEAKER_STYLES.length];
	}
</script>

<div class="flex flex-col gap-4 rounded-2xl border border-border bg-muted/20 p-4 sm:p-5">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<MessageSquareText class="size-4 text-primary" aria-hidden="true" />
			<h3 class="text-sm font-semibold text-foreground">Naskah Dialog (スクリプト)</h3>
		</div>
		{#if hasAnyFurigana}
			<Button
				type="button"
				size="sm"
				variant="outline"
				class="h-7 gap-1.5 text-xs"
				onclick={() => (showFurigana = !showFurigana)}
			>
				{#if showFurigana}
					<EyeOff class="size-3.5" aria-hidden="true" />
					<span>Sembunyikan Furigana</span>
				{:else}
					<Eye class="size-3.5" aria-hidden="true" />
					<span>Tampilkan Furigana</span>
				{/if}
			</Button>
		{/if}
	</div>

	{#if script.length > 0}
		<ol class="flex flex-col gap-3" data-listening-script>
			{#each script as turn, idx (idx)}
				<li class="flex flex-col gap-2 rounded-xl border border-border/70 bg-card p-3 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
					<div class="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-3">
						<Badge variant="outline" class={`w-fit shrink-0 text-xs ${speakerBadgeClass(turn.speaker)}`}>
							{turn.speaker || 'Narator'}
						</Badge>
						<p class="text-base leading-relaxed text-foreground" lang="ja">
							{#each getTurnDisplaySegments(turn) as seg, segIdx (segIdx)}
								{#if showFurigana && seg.reading}
									<ruby>{seg.text}<rt class="text-[0.65em] text-muted-foreground">{seg.reading}</rt></ruby>
								{:else}
									{seg.text}
								{/if}
							{/each}
						</p>
					</div>
					{#if itemId && turn.text.trim()}
						<Button
							type="button"
							size="sm"
							variant="ghost"
							class="h-7 shrink-0 gap-1 self-start text-xs text-muted-foreground hover:text-primary"
							data-practice-listening-turn={listeningTurnItemKey(itemId, idx)}
							onclick={() => openTurnPractice(idx, turn)}
						>
							<Mic class="size-3.5" aria-hidden="true" />
							<span>Latih Pelafalan</span>
						</Button>
					{/if}
				</li>
			{/each}
		</ol>
	{:else}
		<p class="text-sm text-muted-foreground">Naskah dialog belum tersedia.</p>
	{/if}

	{#if sanitizedExplanation}
		<div class="border-t border-border pt-4">
			<h4 class="mb-2 text-sm font-semibold text-foreground">Pembahasan</h4>
			<div
				class="prose prose-sm max-w-none text-foreground dark:prose-invert"
				data-listening-explanation
			>
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html sanitizedExplanation}
			</div>
		</div>
	{/if}
</div>

<PronunciationPracticeDialog bind:open={speakingOpen} target={speakingTarget} />
