<script lang="ts">
	import * as Field from '$lib/components/ui/field';
	import * as InputGroup from '$lib/components/ui/input-group';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import Lock from '@lucide/svelte/icons/lock';
	import Mail from '@lucide/svelte/icons/mail';
	import User from '@lucide/svelte/icons/user';

	interface Props {
		field: {
			name: string;
			state: { value: string; meta: { isTouched: boolean; errors: readonly unknown[] } };
			handleChange: (value: string) => void;
			handleBlur: () => void;
		};
		label: string;
		placeholder: string;
		autocomplete: 'nickname' | 'email' | 'current-password' | 'new-password';
	}

	let { field, label, placeholder, autocomplete }: Props = $props();
	let visible = $state(false);
	const password = $derived(autocomplete === 'current-password' || autocomplete === 'new-password');
	const Icon = $derived(password ? Lock : autocomplete === 'email' ? Mail : User);
	const invalid = $derived(field.state.meta.isTouched && field.state.meta.errors.length > 0);
</script>

<Field.Field data-invalid={invalid} class="gap-1.5">
	<Field.Label for={field.name}>{label}</Field.Label>
	<InputGroup.Root class="h-11 rounded-xl">
		<InputGroup.Addon><Icon aria-hidden="true" /></InputGroup.Addon>
		<InputGroup.Input
			id={field.name}
			name={field.name}
			type={password && !visible ? 'password' : autocomplete === 'email' ? 'email' : 'text'}
			{autocomplete}
			{placeholder}
			value={field.state.value}
			oninput={(event) => field.handleChange(event.currentTarget.value)}
			onblur={field.handleBlur}
			aria-invalid={invalid}
			aria-describedby={invalid ? `${field.name}-error` : undefined}
		/>
		{#if password}
			<InputGroup.Addon align="inline-end">
				<InputGroup.Button
					size="icon-sm"
					type="button"
					aria-label={`${visible ? 'Sembunyikan' : 'Tampilkan'} ${label.toLowerCase()}`}
					onclick={() => (visible = !visible)}
				>
					{#if visible}<EyeOff aria-hidden="true" />{:else}<Eye aria-hidden="true" />{/if}
				</InputGroup.Button>
			</InputGroup.Addon>
		{/if}
	</InputGroup.Root>
	{#if invalid}
		<Field.Error id={`${field.name}-error`}>{field.state.meta.errors.join(', ')}</Field.Error>
	{/if}
</Field.Field>
