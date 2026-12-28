<script lang="ts">
	import sakura from '$lib/assets/images/belajar-sakura.svg';
	import torii from '$lib/assets/images/belajar-torii.svg';

	let { variant = 0 }: { variant?: number } = $props();
</script>

<img src={variant % 2 === 0 ? torii : sakura} alt="" width="180" height="144" class="w-full" />
