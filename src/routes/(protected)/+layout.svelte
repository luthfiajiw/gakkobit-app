<script lang="ts">
	import '@fontsource-variable/noto-sans-jp';
	import '@fontsource/kaisei-tokumin';
	import { DEFAULT_AVATAR_URL } from '$lib/constants/assets';
	import ActivityRewards from '$features/activity/presentation/components/activity-rewards.svelte';
	import { onMount } from 'svelte';
	import type { Pathname } from '$app/types';
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import {
	getSrsSummaryUseCase
} from '$dependencies/srs.dependency';
	import { updateUserPreferencesUseCase } from '$dependencies/user.dependency';
	import { signOutClient } from '$features/auth/presentation/models/auth-client-signout';
	import {
		createCourseLearningState,
		setCourseLearningContext
	} from '$features/course/presentation/contexts/course-learning-context.svelte';
	import {
		createAssessmentState,
		setAssessmentContext
	} from '$features/question/presentation/contexts/assessment-context.svelte';
	import AssessmentAppBar from '$features/question/presentation/components/assessment-app-bar.svelte';
	import {
		createSrsSummaryState,
		setSrsSummaryContext
	} from '$features/srs/presentation/contexts/srs-summary-context.svelte';
	import { buildProtectedBreadcrumbs } from '$lib/navigation/protected-breadcrumbs';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import * as Breadcrumb from '$lib/components/ui/breadcrumb/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import AppSidebar from '$lib/components/app-sidebar.svelte';
	import { Toaster } from '$lib/components/ui/sonner/index.js';
	import { LoaderCircle, LogOut, User } from '@lucide/svelte';
	import type { LayoutProps } from './$types';

	interface AssessmentPageData {
		backHref: string;
		errorMessage: string | null;
	}

	let { data, children }: LayoutProps = $props();

	let isSigningOut = $state(false);
	let signOutError = $state(false);

	const displayName = $derived(data.user?.display_name ?? 'Pengguna');
	const breadcrumbs = $derived(buildProtectedBreadcrumbs(page.route.id, page.params));
	const isAssessmentRoute = $derived(
		page.route.id?.startsWith('/(protected)/exam') === true ||
			page.route.id?.startsWith('/(protected)/practice') === true
	);
	const isAdminRoute = $derived(page.url.pathname.startsWith('/admin'));
	const isSamePageNavigation = $derived(
		Boolean(
			navigating.to &&
				navigating.from &&
				navigating.from.url.pathname === navigating.to.url.pathname
		)
	);
	const showAdminPageSkeleton = $derived(
		Boolean(isAdminRoute && navigating.to && !isSamePageNavigation)
	);
	const assessmentData = $derived(page.data as Partial<AssessmentPageData>);

	const assessmentState = createAssessmentState();
	setAssessmentContext(assessmentState);

	const activeAssessmentAttempt = $derived.by(() => {
		const response = assessmentState.attemptResponse;
		if (!response) return null;
		return response.data.question_set.id === page.params.id ? response.data : null;
	});

	setCourseLearningContext(
		createCourseLearningState(() => {
			const routeId = page.route.id;
			return (
				page.url.searchParams.get('courseId') ??
				(routeId?.includes('/courses/[id]') ? page.params.id : null)
			);
		})
	);

	setSrsSummaryContext(
		createSrsSummaryState(
			() => data.srsSummary ?? null,
			() => getSrsSummaryUseCase.exec()
		)
	);

	onMount(() => {
		const userId = data.user?.id;
		if (!userId) return;
		const tzStorageKey = `gakkobit:tz-synced:${userId}`;
		try {
			if (sessionStorage.getItem(tzStorageKey)) return;
			const detectedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
			if (!detectedTimezone) return;
			sessionStorage.setItem(tzStorageKey, detectedTimezone);
			void updateUserPreferencesUseCase
				.exec({
					timezone: detectedTimezone,
					manual_timezone: false
				})
				.catch(() => {
					// Silent auto-detect should never interrupt navigation.
				});
		} catch {
			// Ignore environments where Intl or sessionStorage is unavailable.
		}
	});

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

{#if data.user && !isAdminRoute}
	{#key data.user.id}
		<ActivityRewards
			user={data.user.id}
			celebrate={data.celebrate}
			paused={isAssessmentRoute || page.url.pathname.includes('/jlpt/')}
		/>
	{/key}
{/if}

<Toaster position="top-right" />

{#if isAssessmentRoute}
	<div class="flex h-svh min-w-0 flex-col overflow-hidden bg-app-background">
		<AssessmentAppBar
			title={activeAssessmentAttempt?.question_set.title ?? 'Assessment Bahasa Jepang'}
			questionCount={activeAssessmentAttempt?.question_set.question_count ?? 0}
			passingScore={activeAssessmentAttempt?.question_set.passing_score ?? 0}
			backHref={assessmentData.backHref ?? '/courses'}
		/>
		<section class="min-h-0 flex-1 overflow-y-auto bg-app-background">
			{@render children?.()}
		</section>
	</div>
{:else}
	<Sidebar.Provider open={data.sidebarOpen}>
		<AppSidebar mode={isAdminRoute ? 'admin' : 'student'} />
		<Sidebar.Inset class="relative h-svh overflow-hidden bg-app-background">
			<header
				class="flex h-12 shrink-0 items-center justify-between gap-2 border-b bg-app-background transition-[width,height] ease-linear"
			>
				<div class="flex min-w-0 flex-1 items-center gap-2 px-2 md:px-4">
					<Sidebar.Trigger />
					{#if !isAdminRoute && breadcrumbs.length}
						<Breadcrumb.Root aria-label="Jejak navigasi" class="min-w-0 pl-1">
							<Breadcrumb.List class="flex-nowrap">
								{#each breadcrumbs as crumb, index (crumb.href)}
									{#if index === breadcrumbs.length - 1}
										<Breadcrumb.Item class="min-w-0">
											<Breadcrumb.Page class="truncate">{crumb.label}</Breadcrumb.Page>
										</Breadcrumb.Item>
									{:else}
										{@const isDirectParent = index === breadcrumbs.length - 2}
										<Breadcrumb.Item
											class={isDirectParent ? 'min-w-0' : 'hidden shrink-0 sm:inline-flex'}
										>
											<Breadcrumb.Link href={crumb.href} class="truncate">{crumb.label}</Breadcrumb.Link>
										</Breadcrumb.Item>
										<Breadcrumb.Separator
											class={isDirectParent ? 'shrink-0' : 'hidden shrink-0 sm:block'}
										/>
									{/if}
								{/each}
							</Breadcrumb.List>
						</Breadcrumb.Root>
					{/if}
				</div>

				<div class="flex shrink-0 items-center pr-3 sm:pr-6">
					<Separator
						orientation="vertical"
						class="mr-4 ml-1 hidden data-[orientation=vertical]:h-5 md:block"
					/>
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<Avatar.Root class="cursor-pointer" {...props}>
									<Avatar.Image
										src={data.user?.avatar_url ??
											DEFAULT_AVATAR_URL}
										alt={displayName}
									/>
									<Avatar.Fallback>{displayName.charAt(0).toUpperCase()}</Avatar.Fallback>
								</Avatar.Root>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content class="w-48" align="end" sideOffset={16}>
							<DropdownMenu.Group>
								<DropdownMenu.Item>
									{#snippet child({ props })}
										<a href={resolve('/profile')} {...props}>
											<User />
											Akun Saya
										</a>
									{/snippet}
								</DropdownMenu.Item>
							</DropdownMenu.Group>
							<DropdownMenu.Separator />
							<DropdownMenu.Item
								variant="destructive"
								disabled={isSigningOut}
								onclick={handleSignOut}
							>
								{#if isSigningOut}
									<LoaderCircle class="animate-spin" />
								{:else}
									<LogOut />
								{/if}
								{signOutError ? 'Gagal keluar. Coba lagi.' : 'Keluar'}
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</div>
			</header>
			<section
				data-app-scroll
				aria-busy={Boolean(navigating.to)}
				class="h-[calc(100svh-4rem)] min-h-0 flex-1 overflow-y-auto bg-app-background group-has-data-[collapsible=icon]/sidebar-wrapper:h-[calc(100svh-3rem)]"
			>
				{#if showAdminPageSkeleton}
					<div class="mx-auto max-w-341.5 space-y-8 p-6 md:p-8" role="status" aria-live="polite">
						<Skeleton class="h-16 w-72 rounded-xl" />
						<Skeleton class="h-64 w-full rounded-2xl" />
					</div>
				{/if}
				{#if isAdminRoute}
					<div class:hidden={showAdminPageSkeleton}>
						{@render children?.()}
					</div>
				{:else}
					{#if data.pathEnabled && navigating.to?.url.pathname.endsWith('/belajar')}
						<div
							role="status"
							class="absolute inset-x-0 top-16 bottom-0 z-20 overflow-hidden bg-app-background"
						>
							<div class="mx-auto max-w-2xl space-y-8 p-6">
								<span class="sr-only">Memuat jalur belajar…</span>
								<Skeleton class="h-12 w-full rounded-xl" />
								<Skeleton class="h-24 w-full rounded-2xl" />
								<Skeleton class="mx-auto size-20 rounded-full" />
								<Skeleton class="ml-[30%] size-20 rounded-full" />
								<Skeleton class="mx-auto size-20 rounded-full" />
							</div>
						</div>
					{/if}
					{#if data.pathEnabled && page.url.searchParams.has('latihan') && !page.url.pathname.endsWith('/belajar')}
						<a
							class="mx-5 mt-4 inline-block font-semibold text-primary-ink"
							href={resolve(
								`/belajar?${new URLSearchParams({ course: page.url.searchParams.get('course') ?? '', latihan: page.url.searchParams.get('latihan') ?? '' })}` as Pathname
							)}
						>
							← Kembali ke latihan
						</a>
					{/if}
					{@render children?.()}
				{/if}
			</section>
		</Sidebar.Inset>
	</Sidebar.Provider>
{/if}
