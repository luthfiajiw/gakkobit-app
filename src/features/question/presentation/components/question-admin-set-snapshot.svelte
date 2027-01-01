<script lang="ts">
	import StatusBadge from '$lib/components/content-status-badge.svelte';
	import type { QuestionAdminEditorData } from '$features/question/domain/entities/question-admin.entity';
	import { initialQuestionAdminContent } from '../models/question-admin-content-form.model';
	import QuestionPreview from './question-admin-question-preview.svelte';

	let { data, historical }: { data: QuestionAdminEditorData; historical: boolean } = $props();

	const set = $derived(initialQuestionAdminContent({ ...data, draft: null }));
	const templateLabels = $derived(
		new Map(
			data.templates.map((template) => [
				String(template.id),
				`${template.script} ${template.character} · ${template.romaji} (${template.source_version})`
			])
		)
	);
	const settings = $derived([
		['Jenis', set.kind === 'final_exam' ? 'Ujian module' : 'Latihan lesson'],
		[
			'Skill',
			set.skill === 'writing' ? 'Writing' : set.skill === 'reading' ? 'Reading' : 'Gabungan'
		],
		['KKM', set.passing_score],
		['Urutan', set.order_index],
		['Jumlah soal dipilih', set.total_questions ?? 'Semua'],
		['Batas waktu', set.time_limit_seconds ? `${set.time_limit_seconds} detik` : 'Tanpa batas'],
		['Maksimum attempt', set.max_attempts ?? 'Bebas'],
		['Jeda', `${set.cooldown_minutes} menit`],
		['Acak soal', set.shuffle_questions ? 'Ya' : 'Tidak']
	]);
</script>

<article class="min-w-0 space-y-6">
	<header class="space-y-1">
		<div class="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
			<span>v{String(data.record?.version ?? 1)}</span>
			{#if historical}
				<span>Versi lama</span>
			{:else if data.record}
				<StatusBadge
					item={{ archived_at: data.record.archived_at, is_published: data.record.is_published }}
				/>
			{/if}
			<span>Hanya baca</span>
		</div>
		<h2 class="text-xl font-semibold wrap-break-word">{set.title}</h2>
	</header>

	<dl class="grid gap-4 rounded-lg border bg-card p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
		{#each settings as [label, value] (label)}
			<div>
				<dt class="text-muted-foreground">{label}</dt>
				<dd class="font-medium">{value}</dd>
			</div>
		{/each}
	</dl>

	<section class="space-y-3">
		<h3 class="text-lg font-semibold">Soal ({set.questions.length})</h3>
		{#each set.questions as question, index (question)}
			<QuestionPreview
				{question}
				number={index + 1}
				templateLabel={question.stroke_template_id
					? templateLabels.get(question.stroke_template_id)
					: undefined}
			/>
		{:else}
			<p class="text-sm text-muted-foreground">Belum ada soal pada versi ini.</p>
		{/each}
	</section>
</article>
