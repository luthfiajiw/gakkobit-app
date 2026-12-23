<script lang="ts">
	import LevelUp from '$features/activity/presentation/components/activity-level-up.svelte';
	import { onMount } from 'svelte';
	import type { Pathname } from '$app/types';
	import { browser } from '$app/environment';
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import { srsRepository } from '$dependencies/srs.dependency';
	import { updateUserPreferencesUseCase } from '$dependencies/user.dependency';
	import {
		setCourseLearningContext,
		type CourseLearningSelection
	} from '$features/course/presentation/contexts/course-learning-context';
	import type { AttemptResponse } from '$features/question/domain/entities/question.entity';
	import { setAssessmentContext } from '$features/question/presentation/contexts/assessment-context';
	import AssessmentAppBar from '$features/question/presentation/components/assessment-app-bar.svelte';
	import type { SrsSummary } from '$features/srs/domain/entities/srs.entity';
	import { setSrsSummaryContext } from '$features/srs/presentation/contexts/srs-summary-context';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
 	import * as Avatar from '$lib/components/ui/avatar/index.js';
 	import * as Breadcrumb from '$lib/components/ui/breadcrumb/index.js';
 	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import AppSidebar from '$lib/components/app-sidebar.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Toaster } from '$lib/components/ui/sonner/index.js';
	import { BellIcon, LoaderCircle, LogOut, User } from 'lucide-svelte';
	import type { LayoutProps } from './$types';

	interface AssessmentPageData {
		backHref: string;
		errorMessage: string | null;
	}

	let { data, children }: LayoutProps = $props();

	const storageKeyPrefix = 'course-learning-selection:';
	const courseLearningSelection = $state<CourseLearningSelection>({
		course: null,
		module: null,
		lessonId: null,
		preferFirstLesson: false
	});
	let isSigningOut = $state(false);
	let signOutError = $state(false);
	let attemptResponse = $state<AttemptResponse | null>(null);
	let srsSummary = $derived<SrsSummary | null>(data.srsSummary ?? null);
	const displayName = $derived(data.user?.display_name ?? 'Pengguna');
	const breadcrumbLabels: Readonly<Record<string, string>> = {
		'/dashboard': 'Dashboard',
		'/courses': 'Kursus',
		'/courses/[id]': 'Detail Kursus',
		'/courses/[id]/lessons': 'Materi',
		'/belajar': 'Belajar',
		'/review': 'Review',
		'/jlpt': 'Simulasi JLPT',
		'/jlpt/placement': 'Placement Test',
		'/jlpt/placement/results/[attemptId]': 'Hasil Placement Test',
		'/jlpt/mistakes': 'Bank Soal Salah',
		'/jlpt/mistakes/review': 'Review Soal Salah',
		'/jlpt/analysis': 'Analisis JLPT',
		'/jlpt/attempts/[attemptId]': 'Hasil Simulasi',
		'/jlpt/mock/[id]': 'Paket Simulasi',
		'/achievements': 'Pencapaian',
		'/certificates': 'Sertifikat',
		'/league': 'Liga',
		'/profile': 'Akun Saya',
		'/profile/social': 'Sosial',
		'/kotoba': 'Kotoba',
		'/kotoba/[id]': 'Set Kotoba',
		'/kotoba/[id]/play': 'Latihan Kotoba',
		'/kanji': 'Kanji',
		'/kanji/[id]': 'Detail Kanji',
		'/bunpou': 'Bunpou',
		'/bunpou/topics/[id]': 'Topik Bunpou',
		'/bunpou/points/[id]': 'Materi Bunpou',
		'/dokkai': 'Dokkai',
		'/dokkai/[id]': 'Materi Dokkai',
		'/choukai': 'Choukai',
		'/choukai/[id]': 'Materi Choukai',
		'/shadowing': 'Shadowing'
	};
	const breadcrumbs = $derived.by(() => {
		const route = page.route.id?.replace(/^\/\(protected\)/, '');
		if (!route || !breadcrumbLabels[route]) return [];

		const trail: { label: string; href: string }[] = [];

		let path = '';
		for (const segment of route.slice(1).split('/')) {
			path += `/${segment}`;
			const label = breadcrumbLabels[path];
			if (!label) continue;
			// Only link prefixes that are pages, not URL-only segments such as "results".
			const href = path.replace(/\[([^\]]+)\]/g, (_, key: keyof typeof page.params) =>
				encodeURIComponent(page.params[key] ?? '')
			);
			trail.push({ label, href: resolve(href as Pathname) });
		}
		return trail;
	});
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
	const activeAssessmentAttempt = $derived.by(() => {
		const response = attemptResponse;
		if (!response) return null;

		return response.data.question_set.id === page.params.id ? response.data : null;
	});
	function getStorageKey(courseId: string): string {
		return `${storageKeyPrefix}${courseId}`;
	}

	function clearCourseLearningSelection(): void {
		courseLearningSelection.course = null;
		courseLearningSelection.module = null;
		courseLearningSelection.lessonId = null;
		courseLearningSelection.preferFirstLesson = false;
	}

	function restoreCourseLearningSelection(courseId: string): void {
		try {
			const serializedSelection = sessionStorage.getItem(getStorageKey(courseId));
			if (!serializedSelection) {
				clearCourseLearningSelection();
				return;
			}

			const storedSelection = JSON.parse(serializedSelection) as Partial<CourseLearningSelection>;
			if (storedSelection.course?.id !== courseId || !storedSelection.module?.id) {
				sessionStorage.removeItem(getStorageKey(courseId));
				clearCourseLearningSelection();
				return;
			}

			courseLearningSelection.course = storedSelection.course;
			courseLearningSelection.module = storedSelection.module;
			courseLearningSelection.lessonId =
				typeof storedSelection.lessonId === 'string' ? storedSelection.lessonId : null;
			courseLearningSelection.preferFirstLesson = Boolean(storedSelection.preferFirstLesson);
		} catch {
			clearCourseLearningSelection();
		}
	}

	function persistCourseLearningSelection(nextSelection: CourseLearningSelection): void {
		if (!browser || !nextSelection.course || !nextSelection.module) return;

		try {
			sessionStorage.setItem(getStorageKey(nextSelection.course.id), JSON.stringify(nextSelection));
		} catch {
			// Context remains usable when storage is unavailable or full.
		}
	}

	$effect(() => {
		const routeId = page.route.id;
		const courseId =
			page.url.searchParams.get('courseId') ??
			(routeId?.includes('/courses/[id]') ? page.params.id : null);
		if (browser && courseId) restoreCourseLearningSelection(courseId);
	});

	setCourseLearningContext({
		get course() {
			return courseLearningSelection.course;
		},
		get module() {
			return courseLearningSelection.module;
		},
		get lessonId() {
			return courseLearningSelection.lessonId;
		},
		get preferFirstLesson() {
			return Boolean(courseLearningSelection.preferFirstLesson);
		},
		select(course, module, options) {
			const preferFirstLesson = Boolean(options?.preferFirstLesson);
			const isSameSelection =
				courseLearningSelection.course?.id === course.id &&
				courseLearningSelection.module?.id === module.id;
			const lessonId =
				preferFirstLesson || !isSameSelection ? null : courseLearningSelection.lessonId;
			courseLearningSelection.course = course;
			courseLearningSelection.module = module;
			courseLearningSelection.lessonId = lessonId;
			courseLearningSelection.preferFirstLesson = preferFirstLesson;
			persistCourseLearningSelection({ course, module, lessonId, preferFirstLesson });
		},
		selectLesson(lessonId) {
			courseLearningSelection.lessonId = lessonId;
			courseLearningSelection.preferFirstLesson = false;
			persistCourseLearningSelection({
				course: courseLearningSelection.course,
				module: courseLearningSelection.module,
				lessonId,
				preferFirstLesson: false
			});
		}
	});

	setAssessmentContext({
		get attemptResponse() {
			return attemptResponse;
		},
		setAttemptResponse(response) {
			attemptResponse = response;
		},
		clearAttemptResponse() {
			attemptResponse = null;
		}
	});

	setSrsSummaryContext({
		get summary() {
			return srsSummary;
		},
		get dueCount() {
			return srsSummary?.due_count ?? 0;
		},
		setSummary(next) {
			srsSummary = next;
		},
		decrementDue(amount = 1) {
			if (!srsSummary) return;
			srsSummary = {
				...srsSummary,
				due_count: Math.max(0, srsSummary.due_count - amount)
			};
		},
		async refresh() {
			try {
				srsSummary = await srsRepository.getSummary();
			} catch {
				// Keep current cached summary when background refresh fails.
			}
		}
	});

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
			const response = await fetch('/api/auth/signout', { method: 'POST' });

			if (!response.ok) {
				signOutError = true;
				return;
			}

			// The auth cookie has already been removed by the response. A client-side
			// navigation can re-run the still-mounted protected layout without a user
			// before it is destroyed. Replace the document so the signed-out state only
			// ever renders the public route.
			window.location.replace(resolve('/signin'));
		} catch {
			signOutError = true;
		} finally {
			isSigningOut = false;
		}
	}
</script>

{#if data.user && !isAdminRoute && data.celebrate}
	{#key data.user.id}<LevelUp
			user={data.user.id}
			paused={isAssessmentRoute || page.url.pathname.includes('/jlpt/')}
		/>{/key}
{/if}

<Toaster position="top-right" />

{#if isAssessmentRoute}
	{#if navigating.to}
		<div
			class="absolute inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-primary/15"
			role="progressbar"
			aria-label="Memuat halaman"
		>
			<div
				class="h-full w-[45%] animate-route-progress bg-primary motion-reduce:w-full motion-reduce:animate-none"
			></div>
		</div>
	{/if}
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
		{#if navigating.to}
			<div
				class="absolute inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-primary/15"
				role="progressbar"
				aria-label="Memuat halaman"
			>
				<div
					class="h-full w-[45%] animate-route-progress bg-primary motion-reduce:w-full motion-reduce:animate-none"
				></div>
			</div>
		{/if}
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
					<Button variant="ghost" size="icon" class="mr-2 md:mr-0">
						<BellIcon />
					</Button>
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
											'https://gcwjewiszjevcgonvhld.supabase.co/storage/v1/object/public/public-avatars/gakkobit-default-ava.jpg'}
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
