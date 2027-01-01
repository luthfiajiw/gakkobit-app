<script lang="ts">
	import type { ManagementFormResult } from '$lib/models/management-form.model';

	import { untrack, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import { Input } from '$lib/components/ui/input';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as Tabs from '$lib/components/ui/tabs';
	import type { CourseAdminEditorData } from '$features/course/domain/entities/course-admin.entity';

	import {
		initialCourseAdminContent,
		type CourseAdminContentFormItem
	} from '$features/course/presentation/models/course-admin-content-form.model';
	import LessonEditor from '$features/course/presentation/components/course-lesson-editor.svelte';
	import ActivityEditor from './course-activity-editor.svelte';
	import { courseAdminContentPayload } from '$features/course/domain/course-admin-content-policy';
	import { ArrowLeft } from '@lucide/svelte';
	import StatusBadge from '$lib/components/content-status-badge.svelte';
	import ManagementAsyncSelect from '$lib/components/management-async-select.svelte';
	import {
		searchCourseAdminLevels,
		searchCourseAdminReferences
	} from '$dependencies/course.dependency';

	let {
		data,
		form,
		assessments
	}: {
		data: CourseAdminEditorData;
		form?: ManagementFormResult;
		assessments?: Snippet<[string, string, boolean]>;
	} = $props();
	const isNew = $derived(data.id === 'new');
	const live = $derived(data.record as Record<string, unknown> | null);
	const hasDraft = $derived(Boolean(data.draft));
	const archived = $derived(Boolean(live?.archived_at));
	const published = $derived(Boolean(live?.is_published));
	const tab = $derived(page.url.searchParams.get('tab'));
	const activeTab = $derived(
		!isNew && (tab === 'questions' || (tab === 'activities' && !archived)) ? tab : 'content'
	);
	let visited = $state({ questions: false, activities: false });
	$effect(() => {
		if (activeTab !== 'content') visited[activeTab] = true;
	});

	function changeTab(value: string) {
		if (value === activeTab) return;
		const url = new URL(page.url);
		if (value === 'content') url.searchParams.delete('tab');
		else url.searchParams.set('tab', value);
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- page.url already includes the resolved base path.
		void goto(url, { replaceState: true, noScroll: true, keepFocus: true });
	}
	// The parent keys this component by resource, so each editor gets fresh form state.
	let item = $state<CourseAdminContentFormItem>(initialCourseAdminContent(untrack(() => data)));
	let selectedParent = $state(
		untrack(() => {
			const id = data.kind === 'lesson' ? item.module_id : item.course_id;
			return id ? { value: id, label: data.parentTitle ?? id } : null;
		})
	);
	let selectedLevel = $state(
		untrack(() =>
			item.level_id ? { value: item.level_id, label: data.levelName ?? item.level_id } : null
		)
	);
	let selectedPrerequisite = $state(
		untrack(() => {
			const id =
				data.kind === 'lesson' ? item.lesson_prerequisites[0] : item.module_prerequisites[0];
			return id ? { value: id, label: data.prerequisiteTitle ?? id } : null;
		})
	);
	let confirmDelete = $state(false);
	let pendingAction = $state<'save' | 'publish' | null>(null);
	function submitContent(action: 'save' | 'publish'): SubmitFunction {
		return ({ cancel }) => {
			if (pendingAction) {
				cancel();
				return;
			}
			pendingAction = action;
			return async ({ update }) => {
				try {
					await update({ reset: false });
				} finally {
					pendingAction = null;
				}
			};
		};
	}
	const title = $derived(
		data.kind === 'course' ? 'Kursus' : data.kind === 'module' ? 'Module' : 'Lesson'
	);
	function payload(): string {
		if (data.kind !== 'course' && isNew) {
			return courseAdminContentPayload(data.kind, {
				...item,
				order_index: item.order_index ?? null
			});
		}
		return courseAdminContentPayload(data.kind, item);
	}
	async function searchPrerequisites(query: string) {
		const options = await searchCourseAdminReferences(
			data.kind === 'lesson' ? 'lesson' : 'module',
			query
		);
		return options.filter((option) => option.value !== data.id);
	}
</script>

<div class="flex flex-col space-y-6">
	<Button variant="outline" size="icon" type="button" onclick={() => window.history.back()}>
		<ArrowLeft />
	</Button>
	<ManagementPageHeader title={`${isNew ? 'Buat' : 'Edit'} ${title}`}>
		<div class="flex items-center gap-2">
			<StatusBadge item={{ archived_at: archived, is_published: published }} />
			{#if hasDraft}
				<span class="text-xs text-muted-foreground">Ada perubahan draft</span>
			{/if}
		</div>
		{#if data.kind !== 'course' && !isNew}
			<p class="text-sm text-muted-foreground">{item.title}</p>
		{/if}
	</ManagementPageHeader>
	{#snippet content()}
		<div class="space-y-6">
			{#if form?.message}
				<p
					role="status"
					class="rounded-lg border border-dusk-200 bg-dusk-50 p-4 text-sm text-dusk-800 dark:border-dusk-800 dark:bg-dusk-950 dark:text-dusk-200"
				>
					{form.message}
				</p>
			{/if}
			<form
				id="course-content-form"
				method="POST"
				action="?/save"
				use:enhance={submitContent('save')}
				data-slot="card"
				data-size="default"
			>
				<div class={Card.cardVariants({ class: 'block space-y-6 px-(--card-spacing)' })}>
					<Input type="hidden" name="payload" value={payload()} />
					<div class="grid gap-4 sm:grid-cols-2">
						<label class="block text-sm font-medium">
							Judul
							<Input bind:value={item.title} required maxlength={160} class="mt-2 h-10" />
						</label>
						<label class="block text-sm font-medium">
							Slug
							<Input
								bind:value={item.slug}
								required
								pattern="[a-z0-9]+(-[a-z0-9]+)*"
								class="mt-2 h-10"
							/>
						</label>
						{#if data.kind === 'course'}
							<ManagementAsyncSelect
								id="course-level"
								label="Level"
								placeholder="Cari level..."
								value={selectedLevel}
								search={searchCourseAdminLevels}
								onValueChange={(option) => {
									selectedLevel = option;
									item.level_id = option?.value ?? '';
								}}
							/>
							<label class="block text-sm font-medium">
								Urutan
								<Input bind:value={item.order_index} type="number" min="0" class="mt-2 h-10" />
							</label>
							<label class="block text-sm font-medium">
								URL thumbnail
								<Input bind:value={item.thumbnail_url} type="url" class="mt-2 h-10" />
							</label>
						{:else if data.kind === 'module'}
							<ManagementAsyncSelect
								id="module-course"
								label="Kursus"
								placeholder="Cari kursus..."
								value={selectedParent}
								search={(query) => searchCourseAdminReferences('course', query)}
								onValueChange={(option) => {
									selectedParent = option;
									item.course_id = option?.value ?? '';
								}}
							/>
							<label class="block text-sm font-medium">
								Urutan
								<Input
									bind:value={item.order_index}
									type="number"
									min="0"
									placeholder={isNew ? 'Otomatis' : undefined}
									class="mt-2 h-10"
								/>
							</label>
							<label class="block text-sm font-medium">
								Estimasi menit
								<Input
									type="number"
									min="0"
									value={item.estimated_minutes ?? ''}
									oninput={(e) =>
										(item.estimated_minutes =
											e.currentTarget.value === '' ? null : Number(e.currentTarget.value))}
									class="mt-2 h-10"
								/>
							</label>
							<label class="flex items-center gap-2 text-sm">
								<Checkbox bind:checked={item.is_mandatory} />
								Wajib
							</label>
							<label class="flex items-center gap-2 text-sm">
								<Checkbox bind:checked={item.is_entry} />
								Module awal (is_entry)
							</label>
						{:else}
							<ManagementAsyncSelect
								id="lesson-module"
								label="Module"
								placeholder="Cari module..."
								value={selectedParent}
								search={(query) => searchCourseAdminReferences('module', query)}
								onValueChange={(option) => {
									selectedParent = option;
									item.module_id = option?.value ?? '';
								}}
							/>
							<label class="block text-sm font-medium">
								Urutan
								<Input
									bind:value={item.order_index}
									type="number"
									min="0"
									placeholder={isNew ? 'Otomatis' : undefined}
									class="mt-2 h-10"
								/>
							</label>
						{/if}
					</div>
					{#if data.kind === 'lesson'}
						<label class="flex items-center gap-2 text-sm">
							<Checkbox bind:checked={item.is_entry} />
							Lesson awal (is_entry)
						</label>
					{/if}
					{#if data.kind !== 'course' && !item.is_entry}
						<ManagementAsyncSelect
							id={`${data.kind}-prerequisites`}
							label={`Prasyarat ${data.kind}`}
							placeholder="Cari prasyarat..."
							description="Prasyarat yang dipilih harus diselesaikan sebelum materi ini dibuka. Kosongkan jika tidak diperlukan."
							value={selectedPrerequisite}
							search={searchPrerequisites}
							onValueChange={(option) => {
								selectedPrerequisite = option;
								const ids = option ? [option.value] : [];
								if (data.kind === 'lesson') item.lesson_prerequisites = ids;
								else item.module_prerequisites = ids;
							}}
						/>
					{/if}
					{#if data.kind !== 'lesson'}
						<label class="block text-sm font-medium">
							Deskripsi
							<Textarea bind:value={item.description} class="mt-2 min-h-24" />
						</label>
					{/if}
				</div>

				{#if data.kind === 'lesson'}
					<div class="mt-4">
						<LessonEditor bind:value={item.content} />
					</div>
				{/if}
			</form>
			<div class="flex justify-between">
				<Button
					type="submit"
					form="course-content-form"
					disabled={pendingAction !== null}
					isLoading={pendingAction === 'save'}
				>
					Simpan Draft
				</Button>

				<div class="flex flex-wrap gap-3">
					<Button
						type="button"
						variant="destructive"
						onclick={() => (confirmDelete = !confirmDelete)}
					>
						Hapus
					</Button>
					{#if !isNew}
						{#if archived}
							<form method="POST" action="?/restore">
								<Button type="submit" variant="outline">Pulihkan</Button>
							</form>
						{:else}
							<form method="POST" action="?/publish" use:enhance={submitContent('publish')}>
								<Button
									type="submit"
									variant="outline"
									disabled={pendingAction !== null}
									isLoading={pendingAction === 'publish'}
								>
									{hasDraft ? 'Terbitkan Perubahan' : 'Terbitkan'}
								</Button>
							</form>
						{/if}
						{#if confirmDelete}
							<form method="POST" action="?/remove">
								<p class="mb-2 text-sm text-red-700">
									Konten dengan riwayat siswa akan diarsipkan. Lanjutkan?
								</p>
								<Button type="submit" variant="destructive">Ya, hapus atau arsipkan</Button>
							</form>
						{/if}
					{/if}
				</div>
			</div>
		</div>
	{/snippet}

	{#if data.kind === 'course'}
		{@render content()}
	{:else}
		{@const parent = data.kind}
		<Tabs.Root
			value={activeTab}
			onValueChange={changeTab}
			activationMode="manual"
			class="min-w-0 flex-col gap-4"
		>
			<div class="max-w-full overflow-x-auto">
				<Tabs.List aria-label={`Editor ${title}`} class="h-auto min-h-8 whitespace-nowrap">
					<Tabs.Trigger value="content">
						{parent === 'lesson' ? 'Materi' : 'Detail Module'}
					</Tabs.Trigger>
					<Tabs.Trigger value="questions" disabled={isNew}>
						{parent === 'lesson' ? 'Question Sets' : 'Ujian Akhir'}
					</Tabs.Trigger>
					<Tabs.Trigger value="activities" disabled={isNew || archived}>
						Latihan pendukung
					</Tabs.Trigger>
				</Tabs.List>
			</div>
			{#if isNew}
				<p class="text-sm text-muted-foreground">
					Simpan draft {title.toLowerCase()} sebelum menambahkan soal atau latihan pendukung.
				</p>
			{/if}
			<Tabs.Content value="content" class="min-w-0 data-[state=inactive]:hidden">
				{@render content()}
			</Tabs.Content>
			<Tabs.Content value="questions" class="min-w-0 data-[state=inactive]:hidden">
				{#if activeTab === 'questions' || visited.questions}
					{@render assessments?.(data.id, item.title, archived)}
				{/if}
			</Tabs.Content>
			<Tabs.Content value="activities" class="min-w-0 data-[state=inactive]:hidden">
				{#if !archived && (activeTab === 'activities' || visited.activities)}
					<ActivityEditor id={data.id} {parent} />
				{/if}
			</Tabs.Content>
		</Tabs.Root>
	{/if}
</div>
