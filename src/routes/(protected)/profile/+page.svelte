<script lang="ts">
	import type { ActionData, PageProps } from './$types';
	import ProfileView from '$features/user/presentation/views/profile-view.svelte';
	import { resolve } from '$app/paths';

	let { data, form }: PageProps & { form?: ActionData } = $props();
</script>

<div class="px-4 pt-4 sm:px-6">
	<a class="text-sm underline" href={resolve('/profile/social')}>Privasi profil publik</a>
</div>
<ProfileView {data} {form} />
