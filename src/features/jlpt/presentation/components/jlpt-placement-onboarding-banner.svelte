<script lang="ts">
	import { resolve } from '$app/paths';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import {
	dismissJlptPlacementOnboardingUseCase
} from '$dependencies/jlpt.dependency';
	import type { PlacementStatusData } from '../../domain/entities/jlpt-placement.entity';
	import { ArrowRight, Compass, Sparkles, X } from '@lucide/svelte';

	interface Props {
		status: PlacementStatusData | null;
	}

	let { status }: Props = $props();

	let dismissed = $state(false);
	let dismissing = $state(false);

	const visible = $derived(Boolean(status?.should_prompt_onboarding) && !dismissed);

	async function handleDismiss() {
		if (dismissing) return;
		dismissing = true;
		try {
			await dismissJlptPlacementOnboardingUseCase.exec();
			dismissed = true;
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal menutup pengingat placement.');
		} finally {
			dismissing = false;
		}
	}
</script>

{#if visible}
	<div
		class="mx-auto mb-2 w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8"
		data-placement-onboarding-banner
	>
		<div
			class="flex flex-col justify-between gap-4 rounded-2xl border-2 border-primary/35 bg-primary/5 p-5 sm:flex-row sm:items-center"
		>
			<div class="flex items-start gap-3.5">
				<span
					class="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
				>
					<Compass class="size-5" aria-hidden="true" />
				</span>
				<div class="space-y-1">
					<div class="flex flex-wrap items-center gap-2">
						<Badge
							variant="outline"
							class="gap-1 border-emerald-300 bg-emerald-50 text-[11px] text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
						>
							<Sparkles class="size-3" />
							Gratis · ±15–25 Menit
						</Badge>
					</div>
					<h2 class="text-base font-bold text-foreground">
						Cari tahu level bahasa Jepang Anda dengan Placement Test!
					</h2>
					<p class="text-xs leading-relaxed text-muted-foreground">
						Tes bertingkat dari Kana hingga N1 untuk mendapatkan rekomendasi kursus dan fokus
						latihan terbaik. Hasil hanya berupa rekomendasi dan tidak mengubah progres lesson.
					</p>
				</div>
			</div>

			<div class="flex shrink-0 flex-wrap items-center gap-2">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					disabled={dismissing}
					onclick={() => void handleDismiss()}
					class="gap-1 text-xs text-muted-foreground"
				>
					<X class="size-3.5" />
					Lewati dulu
				</Button>
				<Button size="sm" href={resolve('/jlpt/placement')} class="gap-1.5">
					Mulai Placement Test (Gratis)
					<ArrowRight class="size-4" />
				</Button>
			</div>
		</div>
	</div>
{/if}
