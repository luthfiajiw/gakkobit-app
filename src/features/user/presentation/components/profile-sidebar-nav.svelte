<script lang="ts">
	import { signOutClient } from '$features/auth/presentation/models/auth-client-signout';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import {
		User as UserIcon,
		Shield,
		SlidersHorizontal,
		RotateCcwClock as History,
		LoaderCircle,
		LogOut
	} from '@lucide/svelte';

	let isSigningOut = $state(false);
	let signOutError = $state(false);

	async function handleSignOut() {
		if (isSigningOut) return;
		isSigningOut = true;
		signOutError = false;
		try {
			const ok = await signOutClient();
			if (!ok) {
				signOutError = true;
			}
		} finally {
			isSigningOut = false;
		}
	}
</script>

<aside class="col-span-12 flex flex-col lg:col-span-4">
	<Card.Root class="gap-3 p-3">
		<div class="px-3 pt-2 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
			Menu
		</div>
		<Tabs.List class="flex w-full flex-col gap-1.5 bg-transparent p-0">
			<Tabs.Trigger
				value="profile"
				class="group flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold transition hover:bg-muted/80 data-[state=active]:bg-muted data-[state=active]:text-foreground"
			>
				<div class="flex items-center gap-3">
					<span
						class="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary-ink transition group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground"
					>
						<UserIcon class="size-4" />
					</span>
					<span>Profil Saya</span>
				</div>
				<span
					class="h-4 w-1.5 rounded-full bg-primary opacity-0 transition-opacity group-data-[state=active]:opacity-100"
				></span>
			</Tabs.Trigger>

			<Tabs.Trigger
				value="learning"
				class="group flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold transition hover:bg-muted/80 data-[state=active]:bg-muted data-[state=active]:text-foreground"
			>
				<div class="flex items-center gap-3">
					<span
						class="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary-ink transition group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground"
					>
						<SlidersHorizontal class="size-4" />
					</span>
					<span>Preferensi Belajar</span>
				</div>
				<span
					class="h-4 w-1.5 rounded-full bg-primary opacity-0 transition-opacity group-data-[state=active]:opacity-100"
				></span>
			</Tabs.Trigger>

			<Tabs.Trigger
				value="history"
				class="group flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold transition hover:bg-muted/80 data-[state=active]:bg-muted data-[state=active]:text-foreground"
			>
				<span class="flex items-center gap-3">
					<span
						class="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary-ink group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground"
					>
						<History class="size-4" aria-hidden="true" />
					</span>
					Riwayat Belajar
				</span>
			</Tabs.Trigger>

			<Tabs.Trigger
				value="security"
				class="group flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold transition hover:bg-muted/80 data-[state=active]:bg-muted data-[state=active]:text-foreground"
			>
				<div class="flex items-center gap-3">
					<span
						class="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary-ink transition group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground"
					>
						<Shield class="size-4" />
					</span>
					<span>Keamanan & Akun</span>
				</div>
				<span
					class="h-4 w-1.5 rounded-full bg-primary opacity-0 transition-opacity group-data-[state=active]:opacity-100"
				></span>
			</Tabs.Trigger>
		</Tabs.List>

		<div class="px-4">
			<Separator orientation="horizontal" class="h-px w-full" />
		</div>

		<!-- Logout Action -->
		<button
			type="button"
			disabled={isSigningOut}
			onclick={handleSignOut}
			class="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold text-destructive transition hover:bg-destructive/10 disabled:opacity-50"
		>
			<span
				class="flex size-7 items-center justify-center rounded-lg bg-destructive/10 text-destructive"
			>
				{#if isSigningOut}
					<LoaderCircle class="size-4 animate-spin" />
				{:else}
					<LogOut class="size-4" />
				{/if}
			</span>
			<span>{isSigningOut ? 'Keluar...' : signOutError ? 'Gagal keluar. Coba lagi.' : 'Keluar'}</span>
		</button>
	</Card.Root>
</aside>
