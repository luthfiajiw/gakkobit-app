<script lang="ts">
	import { goto } from '$app/navigation';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import { buttonVariants } from '$lib/components/ui/button/index.js';
	import { untrack, type ComponentProps } from 'svelte';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { navigating, page } from '$app/state';
	import type { AuthUser } from '$features/auth/domain/entities/auth.entity';
	import { tryGetSrsSummaryContext } from '$features/srs/presentation/contexts/srs-summary-context';
	import { cn } from '$lib/utils.js';
	import logo from '$lib/assets/images/gakkobit-logo.webp';
	import logoFull from '$lib/assets/images/gakkobit-full-logo.webp';
	import kanjiIcon from '$lib/assets/icons/kanji.svg';
	import {
		House,
		BookOpen,
		BookOpenText,
		GraduationCap,
		Headphones,
		Zap,
		BookText,
		Languages,
		Layers,
		ClipboardCheck,
		FileText,
		ChartColumn,
		Users,
		ArrowUpRight,
		ArrowDownLeft,
		PenTool,
		Store,
		Tag,
		Award,
		Package,
		BookMarked,
		BarChart3,
		Compass
	} from 'lucide-svelte';

	let {
		mode = 'student',
		ref = $bindable(null),
		collapsible = 'icon',
		class: className,
		...restProps
	}: ComponentProps<typeof Sidebar.Root> & { mode?: 'student' | 'admin' } = $props();
	const adminNav = [
		{ name: 'Ringkasan', url: '/admin', icon: House },
		{ name: 'Kursus & Materi', url: '/admin/courses', icon: BookOpen },
		{ name: 'Level & Harga', url: '/admin/levels', icon: Tag },
		{ name: 'Kotoba', url: '/admin/kotoba', icon: Languages },
		{ name: 'Kanji', url: '/admin/kanji', icon: PenTool },
		{ name: 'Bunpou', url: '/admin/bunpou', icon: BookText },
		{ name: 'Dokkai', url: '/admin/dokkai', icon: BookOpenText },
		{ name: 'Choukai', url: '/admin/choukai', icon: Headphones },
		{ name: 'Bank Soal JLPT', url: '/admin/jlpt/questions', icon: Award },
		{ name: 'Paket Mock JLPT', url: '/admin/jlpt/packages', icon: Package },
		{ name: 'Question Sets', url: '/admin/question-sets', icon: ClipboardCheck },
		{ name: 'Template Kana', url: '/admin/kana-templates', icon: FileText },
		{ name: 'Pengguna', url: '/admin/users', icon: Users },
		{ name: 'Moderasi Liga', url: '/admin/leagues', icon: ChartColumn },
		{ name: 'Pencapaian', url: '/admin/achievements', icon: Award },
		{ name: 'Sertifikat', url: '/admin/certificates', icon: Award }
	];

	const mainNav = [
		{
			name: 'Dashboard',
			url: '/dashboard',
			icon: House
		},
		{
			name: 'Kursus',
			url: '/courses',
			icon: BookOpen
		},
		{
			name: 'Belajar',
			url: '/belajar',
			icon: GraduationCap
		},
		{
			name: 'Review',
			url: '/review',
			icon: Layers
		},
		{
			name: 'Tata Bahasa',
			url: '/bunpou',
			icon: BookText
		},
		{
			name: 'Latihan',
			url: '/practice',
			icon: Zap
		},
		{
			name: 'Simulasi JLPT',
			url: '/jlpt',
			icon: Award
		},
		{
			name: 'Placement Test',
			url: '/jlpt/placement',
			icon: Compass
		},
		{
			name: 'Bank Soal Salah',
			url: '/jlpt/mistakes',
			icon: BookMarked
		},
		{
			name: 'Analisis JLPT',
			url: '/jlpt/analysis',
			icon: BarChart3
		},
		{
			name: 'Ujian & Evaluasi',
			url: '/exam',
			icon: ClipboardCheck
		},
		{
			name: 'Progress',
			url: '/progress',
			icon: ChartColumn
		},
		{ name: 'Liga', url: '/league', icon: ChartColumn },
		{ name: 'Pencapaian', url: '/achievements', icon: Award },
		{ name: 'Sertifikat', url: '/certificates', icon: FileText }
	];

	const sidebar = Sidebar.useSidebar();
	const srsSummaryContext = tryGetSrsSummaryContext();
	const reviewDueCount = $derived(srsSummaryContext?.dueCount ?? 0);
	const reviewBadgeLabel = $derived(reviewDueCount > 99 ? '99+' : String(reviewDueCount));
	const isAdmin = $derived((page.data.user as AuthUser | undefined)?.role === 'Admin');
	let previousRouteKey: string | null = null;

	$effect(() => {
		const targetUrl = navigating.to?.url ?? page.url;
		const targetRouteKey = `${targetUrl.pathname}${targetUrl.search}`;

		if (previousRouteKey !== null && targetRouteKey !== previousRouteKey) {
			untrack(() => {
				if (sidebar.isMobile) {
					sidebar.setOpenMobile(false);
				}
			});
		}

		previousRouteKey = targetRouteKey;
	});

	function menuButtonClass(active: boolean, compact = false): string {
		return cn(
			'border-2 border-transparent',
			!active && 'bg-transparent',
			!active &&
				!compact &&
				'rounded-lg text-sm font-medium text-kelp-600 transition-colors hover:bg-kelp-100/80 hover:text-kelp-900 dark:text-kelp-300 dark:hover:bg-kelp-800',
			active && buttonVariants({ variant: 'default' }),
			'justify-start group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!',
			compact ? 'h-8 px-1.5 py-1.5' : 'h-10 px-2.5',
			active &&
				'hover:text-primary-foreground active:bg-primary active:text-primary-foreground data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground data-active:hover:bg-[color-mix(in_oklch,var(--color-primary),var(--color-primary-foreground)_10%)]'
		);
	}

	function isItemActive(url: string): boolean {
		const currentPath = page.url.pathname;
		if (mode === 'admin') {
			if (url === '/admin') return currentPath === url;
			if (url === '/admin/question-sets')
				return currentPath.startsWith(url) || currentPath.startsWith('/admin/content/question_set');
			if (url === '/admin/jlpt/questions')
				return (
					currentPath.startsWith('/admin/jlpt/questions') ||
					currentPath.startsWith('/admin/jlpt/stimulus-groups')
				);
			if (url === '/admin/courses')
				return (
					currentPath.startsWith(url) ||
					/^\/admin\/content\/(course|module|lesson)\//.test(currentPath)
				);
		}
		if (url === '/dashboard') {
			return currentPath === '/dashboard';
		}
		if (url === '/jlpt') {
			return (
				currentPath === '/jlpt' ||
				currentPath.startsWith('/jlpt/mock') ||
				currentPath.startsWith('/jlpt/attempts')
			);
		}
		if (url === '/belajar') {
			return (
				currentPath.startsWith('/belajar') ||
				currentPath.startsWith('/kanji') ||
				currentPath.startsWith('/dokkai') ||
				currentPath.startsWith('/choukai') ||
				currentPath.startsWith('/shadowing')
			);
		}
		return currentPath.startsWith(url);
	}
</script>

<Sidebar.Root bind:ref {collapsible} class={cn('', className)} {...restProps}>
	<Sidebar.Header
		class="flex flex-row items-center gap-3 bg-sidebar px-3 py-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-3"
	>
		<img
			src={logo}
			alt="NihongoPro Logo"
			class="hidden size-6 object-cover group-data-[collapsible=icon]:block"
		/>
		<div class="flex flex-col gap-1 group-data-[collapsible=icon]:hidden">
			<img src={logoFull} alt="NihongoPro Logo" class="h-11 object-cover" />
		</div>
	</Sidebar.Header>

	<Sidebar.Content
		class="flex h-full flex-col bg-sidebar px-3 py-2 group-data-[collapsible=icon]:px-2"
	>
		<Sidebar.Group class="p-0">
			<Sidebar.Menu class="space-y-2">
				{#each mode === 'admin' ? adminNav : mainNav as item (item.name)}
					{@const active = isItemActive(item.url)}
					<Sidebar.MenuItem>
						<Sidebar.MenuButton
							isActive={active}
							tooltipContent={item.url === '/review' && reviewDueCount > 0
								? `${item.name} (${reviewBadgeLabel})`
								: item.name}
							aria-label={item.url === '/review' && reviewDueCount > 0
								? `${item.name} (${reviewDueCount} kartu jatuh tempo)`
								: item.name}
							class={cn('relative', menuButtonClass(active), '[&_svg]:size-4 [&_svg]:shrink-0')}
						>
							{#snippet child({ props })}
								<button
									type="button"
									{...props}
									onclick={() => goto(resolve(item.url as Pathname))}
								>
									{#if item.url === '/belajar' || item.url === '/admin/kotoba'}
										{#if active}
											<span
												aria-hidden="true"
												class="mr-1 size-4 shrink-0 bg-current mask-contain mask-center mask-no-repeat group-data-[collapsible=icon]:mr-0"
												style:mask-image={`url(${JSON.stringify(kanjiIcon)})`}
											></span>
										{:else}
											<span
												aria-hidden="true"
												class="mr-1 size-4 shrink-0 bg-current mask-contain mask-center mask-no-repeat group-data-[collapsible=icon]:mr-0"
												style:mask-image={`url(${JSON.stringify(kanjiIcon)})`}
											></span>
										{/if}
									{:else}
										<item.icon
											class={cn(
												'mr-1 size-4 shrink-0 transition-colors group-data-[collapsible=icon]:mr-0',
												!active && 'text-kelp-600 dark:text-kelp-400'
											)}
										/>
									{/if}
									<span class="group-data-[collapsible=icon]:hidden">{item.name}</span>
									{#if item.url === '/review' && reviewDueCount > 0}
										<span
											class={cn(
												'ml-auto inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold group-data-[collapsible=icon]:hidden',
												active
													? 'bg-primary-foreground/20 text-primary-foreground'
													: 'bg-primary text-primary-foreground'
											)}
										>
											{reviewBadgeLabel}
										</span>
										<span
											aria-hidden="true"
											class={cn(
												'absolute top-1.5 right-1.5 hidden size-2 rounded-full group-data-[collapsible=icon]:block',
												active ? 'bg-primary-foreground' : 'bg-primary'
											)}
										></span>
									{/if}
								</button>
							{/snippet}
						</Sidebar.MenuButton>
					</Sidebar.MenuItem>
				{/each}
			</Sidebar.Menu>
		</Sidebar.Group>

		<div class="mt-5 border-t border-kelp-100 pt-5">
			<button
				type="button"
				onclick={() => {}}
				class="flex w-full items-center gap-3 rounded-lg border border-yellow-500 px-3 py-3 text-sm font-medium text-yellow-500 group-data-[collapsible=icon]:justify-center hover:bg-kelp-50"
			>
				<Store class="size-4 shrink-0" />
				<span class="group-data-[collapsible=icon]:hidden">Beli Kursus</span>
			</button>
		</div>

		{#if isAdmin}
			<div class="border-kelp-100 pt-4">
				<button
					type="button"
					onclick={() => {
						if (mode === 'admin') {
							goto(resolve('/dashboard'));
						} else {
							goto(resolve('/admin'));
						}
					}}
					class="flex w-full items-center gap-2 rounded-lg border border-kelp-200 px-3 py-3 text-sm font-medium text-kelp-500 group-data-[collapsible=icon]:justify-center hover:bg-kelp-50"
				>
					{#if mode !== 'admin'}
						<ArrowDownLeft class="size-4 shrink-0" />
						<span class="group-data-[collapsible=icon]:hidden">Dashboard Admin</span>
					{:else}
						<ArrowUpRight class="size-4 shrink-0" />
						<span class="group-data-[collapsible=icon]:hidden">Dashboard Siswa</span>
					{/if}
				</button>
			</div>
		{/if}
	</Sidebar.Content>
</Sidebar.Root>
