<script lang="ts">
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Camera, Sparkles, TrendingUpIcon } from '@lucide/svelte';
	import LevelProgress from '$features/activity/presentation/components/activity-level-progress.svelte';
	import type { AccountLevel } from '$features/activity/domain/entities/activity.entity';
	import type { UserProfileData } from '../../domain/entities/user-profile.entity';
	import googleLogo from '$lib/assets/images/google-logo.png';

	interface Props {
		profile: UserProfileData;
		accountLevel?: AccountLevel | null;
		currentAvatar: string;
		defaultAvatar: string;
		onOpenAvatarDialog: () => void;
		onResetAvatar: () => void;
	}

	let {
		profile,
		accountLevel,
		currentAvatar,
		defaultAvatar,
		onOpenAvatarDialog,
		onResetAvatar
	}: Props = $props();
</script>

<Card.Root class="p-4 sm:p-6">
	<Card.Content class="flex flex-col gap-5 p-0">
		<div class="flex flex-col items-center gap-4 text-center">
			<div class="relative shrink-0">
				<Avatar.Root
					class="size-28 overflow-hidden rounded-full border-2 border-border shadow-sm md:size-28"
				>
					<Avatar.Image src={currentAvatar || defaultAvatar} alt={profile.display_name} />
					<Avatar.Fallback class="bg-muted text-2xl font-bold text-foreground">
						{profile.display_name?.charAt(0)?.toUpperCase() ?? 'U'}
					</Avatar.Fallback>
				</Avatar.Root>

				<Button
					type="button"
					size="icon"
					class="absolute right-0 bottom-0 size-8 rounded-full border-2 border-background shadow-sm transition-transform hover:scale-105 active:scale-95"
					onclick={onOpenAvatarDialog}
					title="Ubah Foto Profil"
				>
					<Camera class="size-4" />
				</Button>
			</div>

			<div class="max-w-full">
				<h2 class="text-xl font-bold tracking-tight break-words text-foreground">
					{profile.display_name}
				</h2>
				<p class="mt-0.5 text-xs break-all text-muted-foreground">
					{profile.email}
				</p>
				<div class="mt-3 flex flex-wrap items-center justify-center gap-2">
					<Badge variant="secondary" class="gap-1.5 px-3 py-1 font-medium">
						<span class="size-2 rounded-full bg-emerald-500"></span>
						{profile.role === 'Admin' ? 'Admin' : 'User Pelajar'}
					</Badge>

					{#if profile.google_linked}
						<Badge variant="outline" class="gap-1.5 px-2.5 py-1 text-xs">
							<img src={googleLogo} alt="Google" class="size-3.5 object-contain" />
							Google
						</Badge>
					{/if}
				</div>
			</div>
		</div>

		{#if accountLevel}
			<div class="w-full space-y-3 rounded-xl border border-border bg-muted/40 p-4">
				<h3 class="flex items-center gap-2 text-sm font-semibold text-foreground">
					<TrendingUpIcon class="size-4 text-primary-ink" aria-hidden="true" />
					Progres Level
				</h3>
				<LevelProgress level={accountLevel} />
			</div>
		{/if}

		<!-- Avatar Action Buttons -->
		<div class="flex w-full flex-col gap-2 border-t pt-3">
			<Button
				variant="outline"
				class="w-full gap-2 text-xs font-semibold"
				onclick={onOpenAvatarDialog}
			>
				<Sparkles data-icon="inline-start" />
				Pilih Preset Avatar Karakter
			</Button>

			{#if currentAvatar && currentAvatar !== defaultAvatar}
				<Button
					variant="ghost"
					class="w-full text-xs text-muted-foreground hover:text-foreground"
					onclick={onResetAvatar}
				>
					Gunakan Avatar Default
				</Button>
			{/if}
		</div>
	</Card.Content>
</Card.Root>
