<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import logo from '$lib/assets/images/gakkobit-wordmark.webp';
	import scenery from '$lib/assets/images/landing-fuji.svg';
	import blossom from '$lib/assets/images/landing-sakura.svg';
	import GoogleSignInButton from './google-sign-in-button.svelte';

	interface Props {
		mode: 'signin' | 'register';
		error: string | null;
		success?: string | null;
		children: Snippet;
	}

	let { mode, error = $bindable(), success, children }: Props = $props();
	const registering = $derived(mode === 'register');
</script>

<main
	class="landing flex min-h-dvh flex-col bg-background text-foreground antialiased md:grid md:grid-cols-2"
>
	<div
		class="sky relative h-[clamp(7rem,18svh,12rem)] shrink-0 overflow-hidden md:sticky md:top-0 md:h-dvh"
	>
		<img
			src={scenery}
			alt=""
			width="1600"
			height="460"
			fetchpriority="high"
			class="absolute bottom-0 size-full object-cover object-[29%_bottom] md:-bottom-[2%] md:h-[min(48%,32vw)] md:object-[43%_bottom]"
		/>
		<img src={blossom} alt="" class="absolute top-0 right-0 w-1/4 md:w-2/3" />
	</div>

	<div class="grid min-w-0 flex-1 place-items-center px-6 py-8 sm:px-10 md:min-h-dvh lg:px-16">
		<div class="w-full max-w-[25rem] min-w-0">
			<a
				href={resolve('/')}
				aria-label="Gakkobit, beranda"
				class="mb-6 block w-fit rounded-sm md:mb-9"
			>
				<img src={logo} alt="Gakkobit" class="w-32 md:w-36" />
			</a>
			<h1
				class="mb-7 text-[1.75rem] leading-tight font-extrabold tracking-[-0.04em] sm:text-4xl md:text-3xl lg:text-4xl"
			>
				{registering ? 'Buat akun' : 'Masuk ke'}
				<span class="relative inline-block text-primary">
					{registering ? 'baru' : 'akunmu'}
					<svg
						aria-hidden="true"
						class="absolute right-0 -bottom-[0.12em] h-[0.2em] w-full"
						viewBox="0 0 290 18"
						preserveAspectRatio="none"
					>
						<path
							fill="var(--landing-gold)"
							d="M1 14C45-2 205-5 272 7l-12 1 30 7C183 7 105 10 5 18Z"
						/>
					</svg>
				</span>
			</h1>
			{#if error}
				<p
					role="alert"
					class="mb-4 rounded-xl bg-destructive/10 p-3 text-sm font-medium wrap-anywhere text-destructive"
				>
					{error}
				</p>
			{/if}
			{#if success}
				<p role="status" class="mb-4 rounded-xl bg-(--landing-sky) p-3 text-sm font-medium">
					{success}
				</p>
			{/if}
			<GoogleSignInButton onError={(message) => (error = message)} />
			{@render children()}
			<p class="mt-6 text-center text-sm text-muted-foreground">
				{#if registering}
					Sudah punya akun? <a
						href={resolve('/signin')}
						class="font-bold text-primary hover:underline"
					>
						Masuk
					</a>
				{:else}
					Belum punya akun? <a
						href={resolve('/register')}
						class="font-bold text-primary hover:underline"
					>
						Daftar
					</a>
				{/if}
			</p>
		</div>
	</div>
</main>

<style>
	.sky {
		background: linear-gradient(var(--landing-sky) 15%, #e6f6f7 48%, #fff3ce 78%);
	}

	main {
		--input: color-mix(in srgb, var(--foreground) 30%, transparent);
		--destructive: var(--primary);
		--muted: var(--landing-sky);
	}
</style>
