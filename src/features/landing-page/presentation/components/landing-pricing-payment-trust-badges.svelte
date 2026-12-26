<script lang="ts">
	import Bot from '@lucide/svelte/icons/bot';
	import InfinityIcon from '@lucide/svelte/icons/infinity';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
</script>

<ul
	class="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-3 border-t pt-5 text-xs font-semibold text-muted-foreground"
	aria-label="Manfaat paket"
>
	<li class="flex items-center gap-1.5">
		<ShieldCheck class="size-4 text-primary" aria-hidden="true" /> Garansi 7 hari
	</li>
	<li class="flex items-center gap-1.5">
		<InfinityIcon class="size-4 text-primary" aria-hidden="true" /> Akses selamanya
	</li>
	<li class="flex items-center gap-1.5">
		<Bot class="size-4 text-primary" aria-hidden="true" /> AI Sensei 24/7
	</li>
</ul>
