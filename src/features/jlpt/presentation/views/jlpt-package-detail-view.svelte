<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import {
	startOrResumeJlptAttemptUseCase
} from '$dependencies/jlpt.dependency';
	import {
		JLPT_FALLBACK_BLUEPRINTS,
		type JlptStudentPackageDetail
	} from '../../domain/entities/jlpt.entity';
	import { formatAttemptDate } from '../models/jlpt-exam.model';
	import {
		ArrowLeft,
		Award,
		CircleCheck as CheckCircle2,
		Clock,
		FileText,
		Lock,
		Play,
		Repeat,
		ShieldExclamationPoint as ShieldAlert,
		Sparkles,
		CircleX as XCircle
	} from '@lucide/svelte';

	interface Props {
		pkg: JlptStudentPackageDetail;
	}

	let { pkg }: Props = $props();

	let starting = $state(false);
	const blueprint = $derived(pkg.blueprint ?? JLPT_FALLBACK_BLUEPRINTS[pkg.level]);

	async function handleStartOrResume() {
		starting = true;
		try {
			const attempt = await startOrResumeJlptAttemptUseCase.exec(pkg.id);
			await goto(resolve(`/jlpt/attempts/${attempt.attempt_id}` as Pathname));
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal memulai simulasi JLPT.');
		} finally {
			starting = false;
		}
	}
</script>

<div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<div>
		<Button
			variant="ghost"
			size="sm"
			href={resolve('/jlpt')}
			class="-ml-2 gap-1.5 text-muted-foreground"
		>
			<ArrowLeft class="size-4" />
			Kembali ke Katalog Simulasi JLPT
		</Button>
	</div>

	<Card.Root>
		<Card.Header class="space-y-3">
			<div class="flex flex-wrap items-center gap-2">
				<Badge variant="outline" class="font-bold">JLPT {pkg.level}</Badge>
				{#if pkg.is_free}
					<Badge
						variant="outline"
						class="gap-1 border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
					>
						<Sparkles class="size-3" />
						Gratis (Teaser)
					</Badge>
				{/if}
			</div>
			<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{pkg.title}</h1>
			{#if pkg.description}
				<p class="text-sm text-muted-foreground">{pkg.description}</p>
			{/if}
		</Card.Header>

		<Card.Content class="space-y-6">
			<!-- Timed Sessions Breakdown -->
			<div class="space-y-3">
				<h2 class="flex items-center gap-2 text-sm font-semibold text-foreground">
					<Clock class="size-4 text-primary-ink" />
					Struktur Sesi Berwaktu ({pkg.total_duration_minutes} menit total · {pkg.total_questions} soal)
				</h2>
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
					{#each pkg.sessions as sess, idx (sess.id)}
						<div class="rounded-xl border border-border bg-muted/20 p-4">
							<p class="text-xs font-medium text-muted-foreground">Sesi {idx + 1}</p>
							<p class="mt-0.5 text-sm font-bold text-foreground">{sess.title}</p>
							<div class="mt-2 flex items-center justify-between text-xs text-muted-foreground">
								<span>{sess.question_count} soal</span>
								<span class="font-semibold text-foreground">{sess.duration_minutes} menit</span>
							</div>
						</div>
					{/each}
				</div>
			</div>

			<!-- Official Scoring Blueprint -->
			<div class="space-y-3">
				<h2 class="flex items-center gap-2 text-sm font-semibold text-foreground">
					<Award class="size-4 text-primary-ink" />
					Skema Penilaian Estimasi (Skala Resmi JLPT {pkg.level})
				</h2>
				<div class="rounded-xl border border-border bg-card p-4 text-xs">
					<div
						class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5"
					>
						<span class="text-muted-foreground">Batas Lulus Total (Estimasi)</span>
						<span class="font-bold text-foreground">
							{blueprint.total_pass_mark} / {blueprint.max_total_score}
						</span>
					</div>
					<div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
						{#each blueprint.scored_sections as sec (sec.section_code)}
							<div class="rounded-lg bg-muted/30 p-2.5">
								<p class="font-semibold text-foreground">{sec.title}</p>
								<p class="mt-0.5 text-muted-foreground">
									Maks {sec.max_score} · Min. lulus {sec.min_pass_score}
								</p>
							</div>
						{/each}
					</div>
				</div>
			</div>

			<!-- Strict Mode Rules -->
			<div
				class="flex items-start gap-3 rounded-xl border border-amber-300/80 bg-amber-50/50 p-4 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-200"
			>
				<ShieldAlert class="mt-0.5 size-4 shrink-0 text-amber-600" />
				<ul class="list-disc space-y-1 pl-4">
					<li>
						Timer setiap sesi disinkronkan dari server dan otomatis terkumpul saat waktu habis.
					</li>
					<li>Anda tidak dapat kembali ke sesi yang sudah selesai atau kedaluwarsa.</li>
					<li>
						Pada sesi Choukai, audio diputar <strong>1 kali</strong>
						tanpa jeda/ulang dengan jeda jawab otomatis.
					</li>
					<li>
						Anda boleh beristirahat antar-sesi dan melanjutkan simulasi dalam batas <strong>
							24 jam
						</strong>
						.
					</li>
				</ul>
			</div>

			<div class="flex flex-wrap items-center justify-end gap-3 pt-2">
				{#if !pkg.has_access}
					<Button href={resolve(`/pricing/${pkg.level}` as Pathname)} class="gap-1.5">
						<Lock class="size-4" />
						Buka Akses Level {pkg.level}
					</Button>
				{:else if pkg.in_progress_attempt_id}
					<Button
						href={resolve(`/jlpt/attempts/${pkg.in_progress_attempt_id}` as Pathname)}
						class="gap-1.5"
					>
						<Play class="size-4" />
						Lanjutkan Simulasi Berjalan
					</Button>
				{:else}
					<Button disabled={starting} onclick={() => void handleStartOrResume()} class="gap-1.5">
						<Play class="size-4" />
						{starting
							? 'Menyiapkan Simulasi...'
							: pkg.attempts_count > 0
								? 'Ulangi Simulasi'
								: 'Mulai Simulasi'}
					</Button>
				{/if}
			</div>
		</Card.Content>
	</Card.Root>

	<!-- Attempt History -->
	<Card.Root>
		<Card.Header>
			<Card.Title class="text-base">Riwayat Percobaan ({pkg.attempts.length})</Card.Title>
		</Card.Header>
		<Card.Content>
			{#if pkg.attempts.length === 0}
				<p class="py-4 text-center text-sm text-muted-foreground">
					Belum ada percobaan pada paket ini.
				</p>
			{:else}
				<div class="divide-y divide-border rounded-lg border border-border">
					{#each pkg.attempts as att (att.attempt_id)}
						<div class="flex flex-wrap items-center justify-between gap-3 p-3.5">
							<div class="space-y-1">
								<div class="flex flex-wrap items-center gap-2">
									{#if att.is_first_attempt}
										<Badge
											variant="outline"
											class="gap-1 border-sky-300 bg-sky-50 text-[11px] text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
										>
											<Sparkles class="size-3" />
											Attempt Pertama
										</Badge>
									{:else}
										<Badge variant="secondary" class="gap-1 text-[11px]">
											<Repeat class="size-3" />
											Pengulangan (#{att.attempt_number})
										</Badge>
									{/if}

									{#if att.status === 'in_progress'}
										<Badge
											variant="outline"
											class="border-amber-300 bg-amber-50 text-[11px] text-amber-800"
										>
											Sedang Berjalan
										</Badge>
									{:else if att.estimated_passed}
										<Badge class="gap-1 bg-emerald-600 text-[11px] text-white hover:bg-emerald-600">
											<CheckCircle2 class="size-3" />
											Estimasi Lulus ({att.estimated_total_score}/180)
										</Badge>
									{:else}
										<Badge variant="destructive" class="gap-1 text-[11px]">
											<XCircle class="size-3" />
											Estimasi Belum Lulus ({att.estimated_total_score ?? 0}/180)
										</Badge>
									{/if}
								</div>
								<p class="text-xs text-muted-foreground">
									Dimulai: {formatAttemptDate(att.started_at)}
									{#if att.submitted_at}
										· Selesai: {formatAttemptDate(att.submitted_at)}
									{/if}
								</p>
							</div>

							<Button
								size="sm"
								variant="outline"
								href={resolve(`/jlpt/attempts/${att.attempt_id}` as Pathname)}
							>
								<FileText class="mr-1.5 size-3.5" />
								{att.status === 'in_progress' ? 'Lanjutkan' : 'Lihat Hasil & Pembahasan'}
							</Button>
						</div>
					{/each}
				</div>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
