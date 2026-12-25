<script lang="ts">
	import courseBg from '$lib/assets/images/course-bg.jpg';
	import { Badge } from '$lib/components/ui/badge';
	import * as Card from '$lib/components/ui/card';
	import { cn } from '$lib/utils';
	import { BookOpenIcon } from '@lucide/svelte';

	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();
</script>

<Card.Root class={cn('w-full justify-center bg-seigaiha bg-size-[32px_16px]', className)}>
	<Card.Content class="lg:px-8">
		<div class="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
			<div class="flex flex-col gap-3 md:col-span-7">
				<Badge variant="secondary" class="h-auto gap-1.5 px-3 py-1 text-xs font-semibold">
					<BookOpenIcon class="size-3.5 text-primary-ink" aria-hidden="true" />
					Kursus
				</Badge>

				<h1
					class="text-xl leading-tight font-bold tracking-tight text-balance text-foreground sm:text-2xl"
				>
					Pilih Level dan Mulai Perjalanan Belajar Bahasa Jepangmu
				</h1>

				<p class="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
					Setiap level memiliki materi yang disusun secara bertahap, mulai dari dasar hingga mahir.
					Pilih level yang sesuai dengan kemampuanmu saat ini.
				</p>
			</div>

			<div class="md:col-span-5">
				<div
					class="w-full overflow-hidden rounded-2xl border border-border/60 bg-secondary/60 p-1.5"
				>
					<img
						src={courseBg}
						alt="Ilustrasi pagoda Jepang dengan pepohonan hijau dan kabut pagi"
						class="h-40 w-full rounded-xl object-cover sm:h-44"
					/>
				</div>
			</div>
		</div>
	</Card.Content>
</Card.Root>
