<script lang="ts">
	import JlptAdminPackageBuilderView from '$features/jlpt/presentation/views/jlpt-admin-package-builder-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>
		{data.detail ? `Susun ${data.detail.title}` : 'Buat Paket Mock JLPT'} - Admin Gakkobit
	</title>
</svelte:head>

<JlptAdminPackageBuilderView detail={data.detail} availableQuestions={data.availableQuestions} />
