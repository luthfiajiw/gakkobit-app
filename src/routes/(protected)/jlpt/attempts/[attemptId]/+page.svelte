<script lang="ts">
	import type { JlptAttemptDetailData } from '$features/jlpt/domain/entities/jlpt.entity';
	import JlptAttemptResultView from '$features/jlpt/presentation/views/jlpt-attempt-result-view.svelte';
	import JlptExamRunnerView from '$features/jlpt/presentation/views/jlpt-exam-runner-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let liveDetail = $state<JlptAttemptDetailData | null>(null);

	const detail = $derived(liveDetail ?? data.detail);
	const isCompleted = $derived(
		detail.attempt.status === 'submitted' || detail.attempt.status === 'expired'
	);
</script>

<svelte:head>
	<title>{detail.attempt.package_title} - Simulasi JLPT Gakkobit</title>
</svelte:head>

{#if isCompleted}
	<JlptAttemptResultView {detail} />
{:else}
	<JlptExamRunnerView
		initialAttempt={detail.attempt}
		initialActiveSession={detail.active_session ?? null}
		onAttemptFinalized={(nextDetail) => {
			liveDetail = nextDetail;
		}}
	/>
{/if}
