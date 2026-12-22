<script lang="ts">
	let { variant = 0 }: { variant?: number } = $props();
</script>

<svg aria-hidden="true" viewBox="0 0 180 144" class="w-full">
	<circle cx="115" cy="50" r="34" fill="#ef846d" />
	<path d="M8 110 68 34Q74 27 83 34L157 110Z" fill="#8299b2" />
	<path d="M47 61 68 34Q74 27 83 34L110 62 91 55 85 65 73 56 58 66 60 55Z" fill="#fff9ed" />
	<path d="M12 105Q50 71 92 103Q149 66 171 110L161 123H18Z" fill="#70958a" />
	<path d="M10 118H170M46 133H134" stroke="#9cbcb9" stroke-width="7" stroke-linecap="round" />
	{#if variant % 2 === 0}
		<path
			d="M53 121 57 61M123 121 119 61M40 76H136M25 53Q88 69 152 53"
			stroke="#bd4d40"
			stroke-width="11"
			fill="none"
		/>
		<path d="M19 46Q88 62 158 46L153 55Q88 71 24 55Z" fill="#54333d" />
		<rect x="81" y="58" width="15" height="24" rx="2" fill="#f4be71" />
	{:else}
		<path d="M126 119 118 71 96 51M120 85 151 60" stroke="#704443" stroke-width="8" fill="none" />
		{#each [[96, 59], [136, 50], [152, 67], [110, 39], [123, 65], [83, 45]] as p, i (p[0])}
			<circle cx={p[0]} cy={p[1]} r="21" fill={i % 2 ? '#f8b9c2' : '#f39ba7'} />
		{/each}
	{/if}
</svg>
