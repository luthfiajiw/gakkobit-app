<script lang="ts">
	import { DEFAULT_AVATAR_URL } from '$lib/constants/assets';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ActivityHistory from '$features/activity/presentation/components/activity-history.svelte';
	import type { AccountLevel } from '$features/activity/domain/entities/activity.entity';
	import type { ActivityHistoryPage } from '$features/activity/domain/entities/activity-history.entity';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import { CircleExclamationPoint as AlertCircle, CircleCheck as CheckCircle2 } from '@lucide/svelte';
	import ProfileSidebarNav from '../components/profile-sidebar-nav.svelte';
	import ProfileAvatarCard from '../components/profile-avatar-card.svelte';
	import ProfileInfoForm from '../components/profile-info-form.svelte';
	import ProfileLearningPreferencesForm from '../components/profile-learning-preferences-form.svelte';
	import ProfileSecurityBanner from '../components/profile-security-banner.svelte';
	import ProfilePasswordForm from '../components/profile-password-form.svelte';
	import ProfileConnectedAccountsCard from '../components/profile-connected-accounts-card.svelte';
	import ProfileSessionsCard from '../components/profile-sessions-card.svelte';
	import ProfileAvatarDialog from '../components/profile-avatar-dialog.svelte';
	import JlptProfilePlacementCard from '$features/jlpt/presentation/components/jlpt-profile-placement-card.svelte';
	import type { PlacementStatusData } from '$features/jlpt/domain/entities/jlpt-placement.entity';
	import type { UserProfileData } from '../../domain/entities/user-profile.entity';
	import type { AuthUser } from '$features/auth/domain/entities/auth.entity';

	interface Props {
		data: {
			profile: UserProfileData;
			accountLevel?: AccountLevel | null;
			placementStatus?: PlacementStatusData | null;
			history?: ActivityHistoryPage | null;
			historyQuery?: string;
		};
		form?: {
			success?: boolean;
			message?: string;
			error?: string;
			user?: AuthUser;
		} | null;
	}

	const DEFAULT_AVATAR =
		DEFAULT_AVATAR_URL;

	let { data, form }: Props = $props();

	function resolveInitialTab(): string {
		const tabParam = page.url.searchParams.get('tab');
		if (
			tabParam === 'learning' ||
			tabParam === 'security' ||
			tabParam === 'profile' ||
			tabParam === 'history'
		) {
			return tabParam;
		}
		return 'profile';
	}

	const activeTab = $derived(resolveInitialTab());
	function selectTab(value: string) {
		if (value === activeTab) return;
		const url = new URL(page.url);
		url.search = value === 'profile' ? '' : new URLSearchParams({ tab: value }).toString();
		void goto(url, { noScroll: true, keepFocus: true });
	}
	let avatarDialogOpen = $state(false);
	let currentAvatar = $derived(data.profile.avatar_url || '');

	function handleAvatarSelected(url: string) {
		currentAvatar = url;
	}

	function handleResetAvatar() {
		currentAvatar = DEFAULT_AVATAR;
	}

	function handleResetFormAvatar() {
		currentAvatar = data.profile.avatar_url || '';
	}
</script>

<svelte:head>
	<title>Akun Saya - Gakkobit</title>
</svelte:head>

<div class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<!-- Page Header -->
	<section class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
		<div class="min-w-0 flex-1 basis-80 space-y-1">
			<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Akun Saya</h1>
			<p class="text-sm leading-relaxed text-muted-foreground">
				Kelola identitas diri, avatar karakter, kredensial kata sandi, dan riwayat sesi masuk akun
				pembelajaran Anda.
			</p>
		</div>
		<a
			class="text-sm font-semibold text-primary-ink underline-offset-4 hover:underline"
			href={resolve('/profile/social')}
		>
			Privasi profil publik
		</a>
	</section>

	<!-- Form Status Feedback -->
	{#if form?.error}
		<div
			class="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
			role="alert"
		>
			<AlertCircle class="size-5 shrink-0" />
			<p>{form.error}</p>
		</div>
	{/if}

	{#if form?.success && form?.message}
		<div
			class="flex items-center gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
			role="status"
		>
			<CheckCircle2 class="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
			<p>{form.message}</p>
		</div>
	{/if}

	<!-- Layout Grid with Vertical Sidebar Navigation -->
	<Tabs.Root
		value={activeTab}
		onValueChange={selectTab}
		class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
	>
		<!-- Left Sidebar Menu -->
		<ProfileSidebarNav />

		<!-- Right Content Area -->
		<div class="col-span-12 flex flex-col gap-6 lg:col-span-8">
			<!-- TAB 1: PROFIL SAYA -->
			<Tabs.Content value="profile" class="flex flex-col gap-6 focus-visible:outline-none">
				<ProfileAvatarCard
					profile={data.profile}
					accountLevel={data.accountLevel}
					{currentAvatar}
					defaultAvatar={DEFAULT_AVATAR}
					onOpenAvatarDialog={() => (avatarDialogOpen = true)}
					onResetAvatar={handleResetAvatar}
				/>

				<ProfileInfoForm
					profile={data.profile}
					{currentAvatar}
					onResetAvatar={handleResetFormAvatar}
				/>

				<JlptProfilePlacementCard
					placementLevel={data.profile.placement_level}
					placementCompletedAt={data.profile.placement_completed_at}
					status={data.placementStatus ?? null}
				/>

				<ProfileSecurityBanner
					sessionsCount={data.profile.sessions?.length || 1}
					onManageSessions={() => selectTab('security')}
				/>
			</Tabs.Content>

			<!-- TAB 2: PREFERENSI BELAJAR -->
			<Tabs.Content value="learning" class="flex flex-col gap-6 focus-visible:outline-none">
				<ProfileLearningPreferencesForm profile={data.profile} />
			</Tabs.Content>

			<Tabs.Content value="history" class="focus-visible:outline-none">
				{#key data.history}
					<ActivityHistory initial={data.history ?? null} query={data.historyQuery ?? ''} />
				{/key}
			</Tabs.Content>

			<!-- TAB 3: KEAMANAN & AKUN -->
			<Tabs.Content value="security" class="flex flex-col gap-6 focus-visible:outline-none">
				<ProfilePasswordForm hasPassword={data.profile.has_password} />

				<ProfileConnectedAccountsCard
					googleLinked={data.profile.google_linked}
					hasPassword={data.profile.has_password}
					email={data.profile.email}
					googleEmail={data.profile.google_email}
				/>

				<ProfileSessionsCard sessions={data.profile.sessions} />
			</Tabs.Content>
		</div>
	</Tabs.Root>
</div>

<!-- Avatar Picker Dialog -->
<ProfileAvatarDialog
	bind:open={avatarDialogOpen}
	currentAvatarUrl={currentAvatar}
	onSelect={handleAvatarSelected}
/>
