<script lang="ts">
	import { onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { Button } from '$lib/components/ui/button';
	import { FieldGroup } from '$lib/components/ui/field';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';

	import { createForm } from '@tanstack/svelte-form';
	import { DomainError } from '../domain/entities/auth.entity';
	import { capitalizeFirst } from '$lib/utils';
	import { registerUseCase } from '$dependencies/auth.dependency';
	import { resolve } from '$app/paths';
	import AuthLayout from './components/auth-layout.svelte';
	import AuthField from './components/auth-field.svelte';

	let serverError = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let redirectTimer: ReturnType<typeof setTimeout> | undefined;

	onDestroy(() => {
		if (redirectTimer !== undefined) {
			clearTimeout(redirectTimer);
		}
	});

	const form = createForm(() => ({
		defaultValues: {
			displayName: '',
			email: '',
			password: '',
			confirmPassword: ''
		},
		onSubmit: async ({ value }) => {
			serverError = null;
			successMessage = null;
			try {
				const result = await registerUseCase.exec({
					display_name: value.displayName.trim(),
					email: value.email.trim(),
					password: value.password,
					confirm_password: value.confirmPassword
				});

				successMessage = result.message || 'Pendaftaran berhasil! Mengalihkan ke halaman masuk...';
				redirectTimer = setTimeout(() => {
					void goto(resolve('/signin'));
				}, 1500);
			} catch (err) {
				serverError =
					err instanceof DomainError
						? capitalizeFirst(err.message)
						: 'Terjadi kesalahan saat pendaftaran akun.';
			}
		}
	}));
</script>

<AuthLayout mode="register" bind:error={serverError} success={successMessage}>
	<form
		onsubmit={(event) => {
			event.preventDefault();
			void form.handleSubmit();
		}}
	>
		<FieldGroup class="gap-3.5">
			<form.Field
				name="displayName"
				validators={{
					onChange: ({ value }) => {
						if (!value.trim()) return 'Nama tampilan tidak boleh kosong.';
					}
				}}
			>
				{#snippet children(field)}
					<AuthField
						{field}
						label="Nama tampilan"
						autocomplete="nickname"
						placeholder="Nama panggilanmu"
					/>
				{/snippet}
			</form.Field>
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
						autocomplete="new-password"
						placeholder="Minimal 6 karakter"
					/>
				{/snippet}
			</form.Field>
			<form.Field
				name="confirmPassword"
				validators={{
					onChangeListenTo: ['password'],
					onChange: ({ value }) => {
						if (!value) return 'Konfirmasi password tidak boleh kosong.';
						if (value !== form.state.values.password) return 'Konfirmasi password tidak cocok.';
					}
				}}
			>
				{#snippet children(field)}
					<AuthField
						{field}
						label="Konfirmasi password"
						autocomplete="new-password"
						placeholder="Ulangi password"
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
						disabled={!canSubmit || isSubmitting || !!successMessage}
						isLoading={isSubmitting}
					>
						Daftar
						{#if !isSubmitting}<ArrowRight data-icon="inline-end" aria-hidden="true" />{/if}
					</Button>
				{/snippet}
			</form.Subscribe>
		</FieldGroup>
	</form>
</AuthLayout>
