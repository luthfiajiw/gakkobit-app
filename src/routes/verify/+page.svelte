<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import logo from '$lib/assets/images/gakkobit-full-logo.webp';

	let code = $state('');
</script>

<svelte:head>
	<title>Verifikasi sertifikat · Gakkobit</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="mx-auto max-w-lg p-5 pt-16 sm:pt-24">
	<div class="space-y-5 rounded-2xl border bg-card p-6 shadow-sm">
		<a href={resolve('/')}><img src={logo} alt="Gakkobit" class="w-36" /></a>
		<h1 class="text-2xl font-bold">Verifikasi sertifikat</h1>
		<form class="space-y-4" onsubmit={(event) => {
			event.preventDefault();
			if (code.trim()) goto(resolve('/verify/[code]', { code: encodeURIComponent(code.trim().toUpperCase()) }));
		}}>
			<label for="verification-code" class="block font-medium">Kode pada sertifikat</label>
			<input id="verification-code" class="w-full rounded-lg border bg-background p-3 uppercase" placeholder="GKB-2026-0000-0000-0000-0000" maxlength="30" required bind:value={code} />
			<Button type="submit">Verifikasi</Button>
		</form>
	</div>
</main>
