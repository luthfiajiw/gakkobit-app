<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import { Button } from '$lib/components/ui/button';
	import { FieldGroup } from '$lib/components/ui/field';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';

	import { createForm } from '@tanstack/svelte-form';
	import { DomainError } from '../domain/entities/auth.entity';
	import { capitalizeFirst } from '$lib/utils';
	import { signInUseCase } from '$dependencies/auth.dependency';
	import { resolve } from '$app/paths';
	import AuthLayout from './components/auth-layout.svelte';
	import AuthField from './components/auth-field.svelte';
	import { resolveSafeRedirectPath } from './models/auth-redirect';

	let serverError = $state<string | null>(null);

	const form = createForm(() => ({
		defaultValues: {
			email: '',
			password: ''
		},
		onSubmit: async ({ value }) => {
			serverError = null;
			try {
				const result = await signInUseCase.exec({
					email: value.email,
					password: value.password
				});

				const redirectPath = resolveSafeRedirectPath(page.url.searchParams.get('redirectTo'));
				const fallbackPath = result.data.role === 'Admin' ? '/admin' : '/dashboard';
				await goto(resolve((redirectPath ?? fallbackPath) as Pathname), {
					invalidateAll: true
				});
			} catch (err) {
				serverError =
					err instanceof DomainError
						? capitalizeFirst(err.message)
						: 'Terjadi kesalahan saat sign in.';
			}
		}
	}));
</script>

<AuthLayout mode="signin" bind:error={serverError}>
	<form
		onsubmit={(event) => {
			event.preventDefault();
			void form.handleSubmit();
		}}
	>
		<FieldGroup class="gap-4">
			<form.Field
				name="email"
				validators={{
					onChange: ({ value }) => {
						if (!value) return 'Email tidak boleh kosong.';
						if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Format email tidak valid.';
					}
				}}
			>
				{#snippet children(field)}
					<AuthField {field} label="Email" autocomplete="email" placeholder="nama@email.com" />
				{/snippet}
			</form.Field>
			<form.Field
				name="password"
				validators={{
					onChange: ({ value }) => {
						if (!value) return 'Password tidak boleh kosong.';
						if (value.length < 6) return 'Password minimal 6 karakter.';
					}
				}}
			>
				{#snippet children(field)}
					<AuthField
						{field}
						label="Password"
						autocomplete="current-password"
						placeholder="Masukkan password"
					/>
				{/snippet}
			</form.Field>
			<form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
				{#snippet children([canSubmit, isSubmitting])}
					<Button
						type="submit"
						size="lg"
						data-flat
						class="mt-2 w-full rounded-full"
						disabled={!canSubmit || isSubmitting}
						isLoading={isSubmitting}
					>
						Masuk
						{#if !isSubmitting}<ArrowRight data-icon="inline-end" aria-hidden="true" />{/if}
					</Button>
				{/snippet}
			</form.Subscribe>
		</FieldGroup>
	</form>
</AuthLayout>
