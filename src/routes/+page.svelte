<script lang="ts">
	import type { PageProps } from './$types';
	import LandingPageView from '$features/landing-page/presentation/views/landing-page-view.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Gakkobit — Belajar bahasa Jepang, sesuai ritmemu</title>
	<meta
		name="description"
		content="Belajar bahasa Jepang dari hiragana hingga persiapan JLPT N1 bersama Gakkobit. Ikuti kursus, perkaya kosakata, dan latih kemampuanmu sesuai level."
	/>
</svelte:head>

<LandingPageView {data} />
