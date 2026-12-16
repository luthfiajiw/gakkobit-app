<script lang="ts">
	import JlptAdminPackagesView from '$features/jlpt/presentation/views/jlpt-admin-packages-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Paket Mock JLPT - Admin Gakkobit</title>
</svelte:head>

<JlptAdminPackagesView items={data.items} meta={data.meta} filters={data.filters} />
