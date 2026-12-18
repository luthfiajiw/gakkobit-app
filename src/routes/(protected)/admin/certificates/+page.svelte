<script lang="ts">
	import CertificateAdminView from '$features/certificate/presentation/views/certificate-admin-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>
<CertificateAdminView documents={data.documents} corrections={data.corrections} />
