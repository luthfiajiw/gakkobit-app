<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { activityRepository } from '$dependencies/activity.dependency';
	import { showXpToast } from '$features/activity/presentation/models/activity-xp-toast.model';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { KanjiDetail } from '../../domain/entities/kanji.entity';
	import KanjiLicenseAttribution from '../components/kanji-license-attribution.svelte';
	import KanjiStrokeAnimator from '../components/kanji-stroke-animator.svelte';
	import KanjiWritingPractice from '../components/kanji-writing-practice.svelte';
	import {
		ArrowLeft,
		ArrowUpRight,
		BookOpen,
		CircleCheck as CheckCircle2,
		PenTool,
		CirclePlay as PlayCircle,
		Sparkles
	} from '@lucide/svelte';

	interface Props {
		detail: KanjiDetail;
	}

	let { detail }: Props = $props();

	let practiceXpMessage = $state<string | null>(null);
	let recordingPractice = $state(false);

	async function handleWritingComplete() {
		if (recordingPractice) return;
		recordingPractice = true;
		try {
			const result = await activityRepository.completePractice({
				kind: 'kanji_practice',
				item_id: detail.id,
				completion_id: crypto.randomUUID()
			});
			if (result.recorded && result.xp_awarded > 0) {
				showXpToast(result, `Latihan menulis ${detail.character}`);
				practiceXpMessage = `+${result.xp_awarded} XP tercatat untuk latihan menulis hari ini!`;
			} else {
				practiceXpMessage =
					'Latihan menulis selesai! XP harian untuk kanji ini sudah tercatat hari ini.';
			}
		} catch {
			// Client writing practice remains usable even if XP recording fails transiently.
		} finally {
			recordingPractice = false;
		}
	}

	const backHref = $derived(
		detail.level
			? (`${resolve('/kanji')}?level=${encodeURIComponent(detail.level)}` as ResolvedPathname)
			: resolve('/kanji')
	);
</script>

<div class="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<Button href={backHref} variant="outline" size="sm" class="gap-1.5">
			<ArrowLeft class="size-4" />
			Kembali ke Daftar Kanji
		</Button>
	</div>

	<!-- Kanji Overview Hero -->
	<Card.Root>
		<Card.Content class="grid grid-cols-1 gap-6 p-6 md:grid-cols-12 md:items-center">
			<div class="flex flex-col items-center justify-center gap-2 md:col-span-3">
				<div
					class="flex size-32 items-center justify-center rounded-3xl border border-amber-200 bg-amber-50/70 text-7xl font-bold text-foreground shadow-xs dark:border-amber-900/60 dark:bg-amber-950/30"
					lang="ja"
				>
					{detail.character}
				</div>
				<div class="flex flex-wrap items-center justify-center gap-1.5">
					{#if detail.level}
						<Badge variant="default" class="text-xs font-bold">{detail.level}</Badge>
					{/if}
					<Badge variant="secondary" class="text-xs tabular-nums">
						{detail.stroke_count} goresan
					</Badge>
					{#if detail.frequency}
						<Badge variant="outline" class="text-xs tabular-nums">
							Frekuensi #{detail.frequency}
						</Badge>
					{/if}
				</div>
			</div>

			<div class="flex flex-col gap-4 md:col-span-9">
				<div>
					<p class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
						Arti Bahasa Indonesia
					</p>
					<h1 class="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
						{detail.meanings_id.join(', ')}
					</h1>
				</div>

				<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<div class="rounded-xl border bg-muted/30 p-3.5">
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Onyomi (音読み)
						</p>
						<div class="mt-1.5 flex flex-wrap gap-1.5">
							{#if detail.onyomi.length > 0}
								{#each detail.onyomi as reading (reading)}
									<Badge variant="secondary" class="text-xs font-medium" lang="ja">
										{reading}
									</Badge>
								{/each}
							{:else}
								<span class="text-xs text-muted-foreground">—</span>
							{/if}
						</div>
					</div>

					<div class="rounded-xl border bg-muted/30 p-3.5">
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Kunyomi (訓読み)
						</p>
						<div class="mt-1.5 flex flex-wrap gap-1.5">
							{#if detail.kunyomi.length > 0}
								{#each detail.kunyomi as reading (reading)}
									<Badge variant="secondary" class="text-xs font-medium" lang="ja">
										{reading}
									</Badge>
								{/each}
							{:else}
								<span class="text-xs text-muted-foreground">—</span>
							{/if}
						</div>
					</div>

					<div class="rounded-xl border bg-muted/30 p-3.5">
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Radikal Kangxi
						</p>
						{#if detail.radical}
							<div class="mt-1.5 flex items-baseline gap-2">
								<span class="text-2xl font-bold text-foreground" lang="ja">
									{detail.radical.character}
								</span>
								<span class="text-xs text-muted-foreground">
									#{detail.radical.id}
									{#if detail.radical.name_id}
										· {detail.radical.name_id}
									{/if}
									({detail.radical.stroke_count} goresan)
								</span>
							</div>
						{:else}
							<p class="mt-1.5 text-xs text-muted-foreground">—</p>
						{/if}
					</div>
				</div>
			</div>
		</Card.Content>
	</Card.Root>

	<!-- Interactive Stroke Animator & Client-Side Writing Practice -->
	<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
		<Card.Root>
			<Card.Header class="border-b pb-4">
				<Card.Title class="flex items-center gap-2 text-lg">
					<PlayCircle class="size-5 text-primary-ink" aria-hidden="true" />
					Animasi Urutan Goresan
				</Card.Title>
				<Card.Description>
					Putar animasi, jalankan per goresan, atau atur kecepatan untuk mempelajari arah tarikan.
				</Card.Description>
			</Card.Header>
			<Card.Content class="pt-6">
				<KanjiStrokeAnimator character={detail.character} strokeData={detail.stroke_data} />
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header class="border-b pb-4">
				<Card.Title class="flex items-center gap-2 text-lg">
					<PenTool class="size-5 text-primary-ink" aria-hidden="true" />
					Latihan Menulis
				</Card.Title>
				<Card.Description>
					Latih menulis langsung di kanvas dengan panduan atau tanpa panduan. Selesaikan sekali per
					hari untuk +2 XP.
				</Card.Description>
			</Card.Header>
			<Card.Content class="flex flex-col gap-3 pt-6">
				<KanjiWritingPractice
					character={detail.character}
					strokeData={detail.stroke_data}
					onComplete={() => void handleWritingComplete()}
				/>
				{#if practiceXpMessage}
					<div
						class="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
						role="status"
					>
						<CheckCircle2 class="size-4 shrink-0" aria-hidden="true" />
						<span>{practiceXpMessage}</span>
					</div>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Examples: Kotoba (automatic linked) + Manual -->
	<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
		<Card.Root>
			<Card.Header class="border-b pb-4">
				<Card.Title class="flex items-center gap-2 text-lg">
					<BookOpen class="size-5 text-primary-ink" aria-hidden="true" />
					Contoh Kata dari Kotoba
				</Card.Title>
				<Card.Description>
					Kosakata aktif dari modul Kotoba yang menggunakan kanji {detail.character}.
				</Card.Description>
			</Card.Header>
			<Card.Content class="pt-4">
				{#if detail.kotoba_examples.length > 0}
					<ul class="divide-y divide-border/60">
						{#each detail.kotoba_examples as example (example.vocabulary_id)}
							<li class="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
								<div class="flex flex-wrap items-baseline justify-between gap-2">
									<div class="flex flex-wrap items-baseline gap-2">
										<span class="text-lg font-bold text-foreground" lang="ja">
											{#if example.furigana && example.furigana.length > 0}
												{#each example.furigana as seg, segIdx (segIdx)}
													{#if seg.reading}
														<ruby>
															{seg.text}<rp>(</rp><rt class="text-[10px] text-muted-foreground">{seg.reading}</rt><rp>)</rp>
														</ruby>
													{:else}
														{seg.text}
													{/if}
												{/each}
											{:else}
												{example.kanji}
											{/if}
										</span>
										{#if example.romaji}
											<span class="text-xs text-muted-foreground">{example.romaji}</span>
										{/if}
									</div>
									<Badge variant="outline" class="text-[11px]">{example.level}</Badge>
								</div>
								<div class="flex flex-wrap items-center justify-between gap-2 text-sm">
									<span class="font-medium text-primary-ink">{example.translation}</span>
									<a
										href={resolve('/(protected)/kotoba/[id]', { id: example.topic_id })}
										class="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary-ink hover:underline"
									>
										{example.topic_title}
										<ArrowUpRight class="size-3.5" aria-hidden="true" />
									</a>
								</div>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="py-6 text-center text-sm text-muted-foreground">
						Belum ada kosakata Kotoba aktif yang memuat kanji ini.
					</p>
				{/if}
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header class="border-b pb-4">
				<Card.Title class="flex items-center gap-2 text-lg">
					<Sparkles class="size-5 text-primary-ink" aria-hidden="true" />
					Contoh Tambahan
				</Card.Title>
				<Card.Description>
					Contoh penggunaan kanji yang dikurasi secara khusus untuk memudahkan hafalan.
				</Card.Description>
			</Card.Header>
			<Card.Content class="pt-4">
				{#if detail.manual_examples.length > 0}
					<ul class="divide-y divide-border/60">
						{#each detail.manual_examples as example (example.id)}
							<li class="flex flex-wrap items-baseline justify-between gap-2 py-3 first:pt-0 last:pb-0">
								<div class="flex flex-wrap items-baseline gap-2">
									<span class="text-lg font-bold text-foreground" lang="ja">
										{#if example.furigana && example.furigana.length > 0}
											{#each example.furigana as seg, segIdx (segIdx)}
												{#if seg.reading}
													<ruby>
														{seg.text}<rp>(</rp><rt class="text-[10px] text-muted-foreground">{seg.reading}</rt><rp>)</rp>
													</ruby>
												{:else}
													{seg.text}
												{/if}
											{/each}
										{:else}
											{example.word}
										{/if}
									</span>
									{#if example.reading && example.reading !== example.word}
										<span class="text-xs text-muted-foreground" lang="ja">({example.reading})</span>
									{/if}
								</div>
								<span class="text-sm font-medium text-primary-ink">{example.meaning_id}</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="py-6 text-center text-sm text-muted-foreground">
						Belum ada contoh tambahan untuk kanji ini.
					</p>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>

	<KanjiLicenseAttribution />
</div>
