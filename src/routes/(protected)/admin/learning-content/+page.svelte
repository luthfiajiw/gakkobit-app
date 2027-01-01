<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import type { Pathname } from '$app/types';
	import * as Select from '$lib/components/ui/select';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let level = $state('');
	let incomplete = $state(false);
	let query = $state('');
	const allLevelsLabel = 'Semua level';
	const allCoursesLabel = 'Semua kursus';
	const allKindsLabel = 'Semua jenis latihan';
	const levels = $derived([
		{ value: '', label: allLevelsLabel },
		...[
			...new Set(
				[...(data.report?.inventory ?? []), ...(data.report?.targets ?? [])].map((i) => i.level)
			)
		]
			.sort()
			.reverse()
			.map((value) => ({ value, label: value }))
	]);
	const courses = $derived([
		{ value: '', label: allCoursesLabel },
		...(data.report?.courses ?? []).map((course) => ({ value: course.id, label: course.title }))
	]);
	const names: Record<string, string> = {
		kotoba: 'Kotoba',
		kanji: 'Kanji',
		grammar: 'Bunpou',
		reading: 'Dokkai',
		listening: 'Choukai',
		speaking: 'Shadowing'
	};
	const kinds = [
		{ value: '', label: allKindsLabel },
		...Object.entries(names).map(([value, label]) => ({ value, label }))
	];
	function filter(course: string, kind: string) {
		return `/admin/learning-content?${new URLSearchParams({ course, kind })}` as import('$app/types').Pathname;
	}
</script>

<svelte:head><title>Pemetaan materi · Gakkobit</title></svelte:head>
<section class="mx-auto max-w-5xl space-y-6 p-6">
	<h1 class="text-2xl font-bold">Pemetaan materi</h1>
	{#if data.report}
		<p>
			Hanya materi dan latihan yang sudah terbit dihitung. Periksa item yang belum dipetakan sebelum
			membatasi akses.
		</p>
		<div class="flex flex-wrap gap-2">
			<Select.Root type="single" items={levels} bind:value={level}>
				<Select.Trigger aria-label="Level JLPT" class="min-w-32">
					<Select.Value placeholder={allLevelsLabel} />
				</Select.Trigger>
				<Select.Content>
					{#each levels as option (option.value)}
						<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
			<Select.Root
				type="single"
				items={courses}
				value={data.course}
				onValueChange={(value) => goto(resolve(filter(value, data.kind)))}
			>
				<Select.Trigger aria-label="Kursus" class="min-w-36 max-w-full">
					<Select.Value placeholder={allCoursesLabel} />
				</Select.Trigger>
				<Select.Content>
					{#each courses as course (course.value)}
						<Select.Item value={course.value} label={course.label}>{course.label}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
			<Select.Root
				type="single"
				items={kinds}
				value={data.kind}
				onValueChange={(value) => goto(resolve(filter(data.course, value)))}
			>
				<Select.Trigger aria-label="Jenis latihan" class="min-w-44">
					<Select.Value placeholder={allKindsLabel} />
				</Select.Trigger>
				<Select.Content>
					{#each kinds as kind (kind.value)}
						<Select.Item value={kind.value} label={kind.label}>{kind.label}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>
		<div class="grid gap-3 sm:grid-cols-3">
			{#each data.report.inventory.filter((i) => !level || i.level === level) as item (item.level + item.activity_type)}
				<div class="rounded-xl border p-4">
					<strong>{item.level} · {names[item.activity_type]}</strong>
					<p>{item.unmapped} dari {item.total} belum dipetakan</p>
					<p>{item.reused} item dipakai di beberapa latihan</p>
				</div>
			{/each}
		</div>
		<h2 class="text-lg font-bold">Latihan per pelajaran dan modul</h2>
		<input
			class="mr-3 rounded-lg border p-2"
			placeholder="Cari kursus, pelajaran, atau modul"
			aria-label="Cari pemetaan"
			bind:value={query}
		/>
		<label>
			<input type="checkbox" bind:checked={incomplete} />
			Hanya yang kosong atau bermasalah
		</label>
		<ul class="divide-y">
			{#each data.report.targets.filter((l) => (!level || l.level === level) && (!incomplete || !l.items || l.missing) && `${l.course} ${l.title}`
						.toLowerCase()
						.includes(query.toLowerCase())) as lesson (lesson.id)}
				<li>
					<button
						class="flex w-full flex-wrap justify-between gap-2 py-3 text-left hover:underline"
						onclick={() =>
							goto(resolve(`/admin/content/${lesson.kind}/${lesson.id}?tab=activities` as Pathname))}
					>
						<span>
							{lesson.level} · {lesson.course} / {lesson.kind === 'lesson' ? 'Pelajaran' : 'Modul'}: {lesson.title}
						</span>
						<strong>
							{lesson.items} item · {lesson.drafts} draf {lesson.missing
								? `· ${lesson.missing} tidak tersedia`
								: ''} →
						</strong>
					</button>
				</li>
			{:else}<li>Tidak ada pelajaran yang cocok.</li>{/each}
		</ul>
	{:else}<p role="alert">Pemetaan materi belum tersedia.</p>{/if}
</section>
