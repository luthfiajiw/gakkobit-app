<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { onMount } from 'svelte';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Menu from '@lucide/svelte/icons/menu';
	import X from '@lucide/svelte/icons/x';
	import type { AuthUser } from '$features/auth/domain/entities/auth.entity';
	import { DEFAULT_AVATAR_URL } from '$lib/constants/assets';
	import logoFull from '$lib/assets/images/gakkobit-wordmark.webp';

	let { user, hasPlans = true }: { user?: AuthUser | null; hasPlans?: boolean } = $props();
	const sections = [
		{ id: 'beranda', label: 'Beranda' },
		{ id: 'cara-belajar', label: 'Cara belajar' },
		{ id: 'harga', label: 'Paket & harga' }
	];
	let menuOpen = $state(false);
	let active = $state('beranda');
	let toggle: HTMLButtonElement;

	onMount(() => {
		if (!document.getElementById('beranda')) {
			active = 'harga';
			return;
		}
		function updateSection() {
			if (
				hasPlans &&
				window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1
			) {
				active = 'harga';
				return;
			}
			active =
				sections.findLast(({ id }) => {
					const section = document.getElementById(id);
					return section && section.getBoundingClientRect().top <= 100;
				})?.id ?? 'beranda';
		}
		updateSection();
		window.addEventListener('scroll', updateSection, { passive: true });
		return () => window.removeEventListener('scroll', updateSection);
	});

	function closeMenu() {
		menuOpen = false;
	}
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape' && menuOpen) {
			closeMenu();
			toggle.focus();
		}
	}}
/>

<header
	class="fixed inset-x-0 top-0 z-50 bg-background/95 backdrop-blur-md"
	class:sky={active === 'beranda' && !menuOpen}
>
	<div class="mx-auto flex h-17 max-w-7xl items-center justify-between gap-3 px-5 sm:h-20 sm:px-10">
		<a href={resolve('/')} onclick={closeMenu} aria-label="Gakkobit, beranda">
			<img alt="Gakkobit" class="w-28 sm:w-36" src={logoFull} />
		</a>
		<nav
			id="landing-nav"
			aria-label="Navigasi utama"
			class:hidden={!menuOpen}
			class="absolute inset-x-0 top-full flex-col gap-2 bg-background p-5 shadow-sm md:static md:flex md:flex-row md:gap-8 md:bg-transparent md:p-0 md:shadow-none"
		>
			{#each sections as section (section.id)}
				{#if section.id !== 'harga' || hasPlans}
					<a
						href={`${resolve('/')}#${section.id}` as ResolvedPathname}
						onclick={closeMenu}
						aria-current={active === section.id ? 'location' : undefined}
						class="block py-3 text-sm font-semibold hover:text-primary aria-current:text-primary md:py-2"
					>
						{section.label}
					</a>
				{/if}
			{/each}
		</nav>
		<div class="flex items-center gap-3">
			{#if user}
				{@const name = user.display_name ?? 'Pengguna'}
				<a href={resolve('/dashboard')} class="text-sm font-bold text-primary hover:underline">
					Dashboard
				</a>
				<a
					href={resolve('/profile')}
					aria-label={`Profil ${name}`}
					class="relative grid size-8 place-items-center overflow-hidden rounded-full bg-muted font-semibold"
				>
					{name.charAt(0).toUpperCase()}
					<img
						src={user.avatar_url ?? DEFAULT_AVATAR_URL}
						alt=""
						width="32"
						height="32"
						class="absolute inset-0 size-full object-cover"
						onerror={(event) => event.currentTarget.setAttribute('hidden', '')}
						onload={(event) => event.currentTarget.removeAttribute('hidden')}
					/>
				</a>
			{:else}
				<a
					href={resolve('/signin')}
					class="inline-flex items-center gap-2 rounded-full border-2 border-primary bg-background px-5 py-2 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
				>
					Masuk <ArrowUpRight class="size-4" aria-hidden="true" />
				</a>
			{/if}
			<button
				type="button"
				bind:this={toggle}
				class="p-1 md:hidden"
				aria-label="Menu navigasi"
				aria-expanded={menuOpen}
				aria-controls="landing-nav"
				onclick={() => (menuOpen = !menuOpen)}
			>
				{#if menuOpen}<X />{:else}<Menu />{/if}
			</button>
		</div>
	</div>
</header>

<style>
	.sky {
		background-color: var(--landing-sky, var(--background));
	}
	@media (min-width: 48rem) {
		nav a[aria-current] {
			box-shadow: inset 0 -2px currentColor;
		}
	}
</style>
