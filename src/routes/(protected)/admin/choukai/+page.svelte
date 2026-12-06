<script lang="ts">
	import ListeningAdminView from '$features/listening/presentation/views/listening-admin-view.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Admin Choukai — Gakkobit</title>
</svelte:head>

<ListeningAdminView items={data.items} meta={data.meta} />
