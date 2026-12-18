<script lang="ts">
	import CertificateView from '$features/certificate/presentation/views/certificate-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

{#key data.course}
	<CertificateView course={data.course} eligibility={data.eligibility} initial={data.documents} available={data.available} defaultName={data.user?.display_name ?? ''} />
{/key}
