<script lang="ts" module>
	import sprite from '$lib/assets/images/achievement-badges.svg';
	import trophy from '$lib/assets/images/achievement-trophy.svg';

	const trophyCode = 'weekly_champion';
	const badges: Record<string, string> = {
		streak_warrior: 'daruma',
		xp_collector: 'coins',
		lesson_explorer: 'torii',
		vocabulary_master: 'fox',
		kanji_master: 'brush',
		grammar_master: 'scroll',
		review_champion: 'cherry',
		listening_expert: 'headphones',
		reading_expert: 'book',
		speaking_star: 'microphone',
		exam_challenger: 'pencil',
		mistake_hunter: 'target',
		first_step: 'sprout',
		first_review: 'cards',
		perfect_score: 'perfect',
		course_graduate: 'graduate',
		league_debut: 'flag',
		top_three: 'medal',
		shogun: 'kabuto',
		n5_challenger: 'n5',
		n4_challenger: 'n4',
		n3_challenger: 'n3',
		n2_challenger: 'n2',
		n1_challenger: 'n1'
	};

	export async function achievementArtUrl(code: string) {
		if (code === trophyCode) return trophy;
		const badge = badges[code];
		if (!badge) return null;

		// SVG images drawn on canvas can't resolve an external <use> reference.
		const response = await fetch(sprite);
		if (!response.ok) throw new Error('Badge gagal dimuat.');
		const source = await response.text();
		const svg = source.replace(
			'</svg>',
			`<use href="#${badge}" fill="none" stroke="#482c38" stroke-width="3.5"
				stroke-linecap="round" stroke-linejoin="round"/></svg>`
		);
		return `data:image/svg+xml,${encodeURIComponent(svg)}`;
	}
</script>

<script lang="ts">
	import { Medal } from '@lucide/svelte';

	let { code, icon, class: className }: { code: string; icon?: string; class: string } = $props();
	const badge = $derived(badges[code]);
</script>

{#if code === trophyCode}
	<img src={trophy} alt="" class={className} />
{:else if badge}
	<svg
		aria-hidden="true"
		viewBox="0 0 100 100"
		class={className}
		fill="none"
		stroke="#482c38"
		stroke-width="3.5"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<use href="{sprite}#{badge}" />
	</svg>
{:else if icon}
	<span aria-hidden="true" class="{className} grid place-items-center text-2xl">{icon}</span>
{:else}
	<Medal aria-hidden="true" class={className} />
{/if}
