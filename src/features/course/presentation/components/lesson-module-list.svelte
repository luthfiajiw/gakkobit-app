<script lang="ts">
	import { CircleCheck as CheckCircle2Icon, CircleIcon, ChevronDownIcon, ChevronRightIcon } from '@lucide/svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import type { Status } from '../../domain/entities/course.entity';

	interface Lesson {
		id: string;
		title: string;
		order: string;
		status?: Status;
		isFree?: boolean;
	}

	interface Module {
		id: string;
		title: string;
		order: string;
		completedCount: string;
		lessons: Lesson[];
	}

	interface Props {
		modules?: Module[];
		activeLessonId?: string;
		isVisible?: boolean;
		onLessonSelect?: (lessonId: string) => void;
	}

	let { modules = [], activeLessonId = '', isVisible = true, onLessonSelect }: Props = $props();

	// Track which modules are collapsed
	let collapsedModules = $state<Set<string>>(new Set());
	let listRef = $state<HTMLDivElement | null>(null);
	let syncedLessonId = '';
	let expandedForLessonId = '';
	let hasSyncedOnce = false;

	function findParentModuleId(lessonId: string): string | null {
		for (const mod of modules) {
			if (mod.lessons.some((lesson) => lesson.id === lessonId)) {
				return mod.id;
			}
		}
		return null;
	}

	function isElementVisible(element: HTMLElement): boolean {
		return element.getClientRects().length > 0;
	}

	function scrollActiveLessonIntoView(button: HTMLButtonElement, smooth: boolean): void {
		const behavior: ScrollBehavior =
			smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto';

		const scrollContainer =
			listRef?.closest<HTMLElement>('[data-slot="scroll-area-viewport"]') ??
			(listRef && listRef.scrollHeight > listRef.clientHeight ? listRef : null);

		if (scrollContainer && scrollContainer.scrollHeight > scrollContainer.clientHeight) {
			const containerRect = scrollContainer.getBoundingClientRect();
			const buttonRect = button.getBoundingClientRect();
			const offsetTop = buttonRect.top - containerRect.top + scrollContainer.scrollTop;
			const maxScrollTop = Math.max(0, scrollContainer.scrollHeight - scrollContainer.clientHeight);
			const targetScrollTop = Math.min(
				maxScrollTop,
				Math.max(0, offsetTop - (scrollContainer.clientHeight - button.offsetHeight) / 2)
			);
			scrollContainer.scrollTo({ top: targetScrollTop, behavior });
			return;
		}

		button.scrollIntoView({ block: 'center', inline: 'nearest', behavior });
	}

	$effect(() => {
		const targetLessonId = activeLessonId;
		const visible = isVisible;

		if (!visible || !targetLessonId || modules.length === 0) {
			if (!visible) {
				syncedLessonId = '';
				hasSyncedOnce = false;
			}
			if (!targetLessonId) {
				syncedLessonId = '';
				expandedForLessonId = '';
			}
			return;
		}

		if (syncedLessonId === targetLessonId) return;

		const parentModuleId = findParentModuleId(targetLessonId);
		if (!parentModuleId) return;

		if (expandedForLessonId !== targetLessonId && collapsedModules.has(parentModuleId)) {
			expandedForLessonId = targetLessonId;
			const next = new SvelteSet(collapsedModules);
			next.delete(parentModuleId);
			collapsedModules = next;
			return;
		}

		const activeButton = listRef?.querySelector<HTMLButtonElement>(
			`[data-lesson-id="${CSS.escape(targetLessonId)}"]`
		);
		if (!activeButton || !isElementVisible(activeButton)) return;

		const shouldUseSmoothScroll = hasSyncedOnce;
		syncedLessonId = targetLessonId;
		expandedForLessonId = targetLessonId;
		hasSyncedOnce = true;

		if (!activeButton.disabled) {
			activeButton.focus({ preventScroll: true });
		}
		scrollActiveLessonIntoView(activeButton, shouldUseSmoothScroll);
	});

	function toggleModule(moduleId: string) {
		const next = new SvelteSet(collapsedModules);
		if (next.has(moduleId)) {
			next.delete(moduleId);
		} else {
			next.add(moduleId);
		}
		collapsedModules = next;
	}
</script>

<div bind:this={listRef} class="min-h-0 flex-1 overflow-y-auto">
	{#each modules as mod (mod.id)}
		{@const isExpanded = !collapsedModules.has(mod.id)}

		<div class={`border-b border-border ${isExpanded ? 'last:border-b-0' : ''} `}>
			<!-- Module Header -->
			<button
				type="button"
				class="flex w-full cursor-pointer items-center justify-between border-none bg-transparent px-4 py-3 text-left transition-colors hover:bg-accent"
				onclick={() => toggleModule(mod.id)}
			>
				<div class="flex flex-col gap-0.5">
					<span class="text-sm font-bold tracking-wider text-muted-foreground uppercase">
						{mod.title}
					</span>
					<span class="text-xs text-muted-foreground/70">{mod.completedCount}</span>
				</div>
				{#if isExpanded}
					<ChevronDownIcon class="size-4 shrink-0 text-dusk-400" />
				{:else}
					<ChevronRightIcon class="size-4 shrink-0 text-dusk-400" />
				{/if}
			</button>

			<!-- Lessons within this module -->
			{#if isExpanded}
				<div class="flex flex-col">
					{#each mod.lessons as lesson (lesson.id)}
						{@const isActive = activeLessonId === lesson.id}
						{@const isLocked = lesson.status === 'locked'}
						<button
							type="button"
							disabled={isLocked}
							data-lesson-id={lesson.id}
							aria-current={isActive ? 'page' : undefined}
							class="flex w-full items-start gap-2.5 bg-transparent py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset {isLocked
								? 'cursor-not-allowed opacity-50'
								: 'cursor-pointer hover:bg-accent'} {isActive
								? 'border-l-[3px] border-solid border-y-transparent border-r-transparent border-l-dusk-500 bg-accent! pr-4 pl-[17px] dark:bg-dusk-900/40'
								: 'border-none px-4'}"
							onclick={() => !isLocked && onLessonSelect?.(lesson.id)}
						>
							<span class="mt-0.5 flex shrink-0 items-center justify-center">
								{#if lesson.status === 'completed'}
									<CheckCircle2Icon class="size-4 text-emerald-500" />
								{:else if lesson.status === 'in_progress'}
									<CircleIcon class="size-4 text-dusk-500" />
								{:else}
									<CircleIcon class="size-4 text-dusk-300 dark:text-dusk-600" />
								{/if}
							</span>

							<div class="flex min-w-0 flex-col gap-0.5">
								<span
									class="text-sm leading-snug {isActive
										? 'font-semibold text-dusk-700 dark:text-dusk-400'
										: 'font-normal text-foreground'}"
								>
									{lesson.title}
								</span>
								<span class="flex items-center gap-1.5 text-xs text-muted-foreground">
									{lesson.order}
									{#if lesson.isFree}
										<span
											class="rounded bg-dusk-100 px-1.5 py-0.5 text-xs font-semibold text-dusk-700 dark:bg-dusk-950/60 dark:text-dusk-400"
										>
											Gratis
										</span>
									{/if}
								</span>
							</div>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/each}
</div>
