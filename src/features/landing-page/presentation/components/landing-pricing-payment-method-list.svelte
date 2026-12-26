<script lang="ts">
	import * as RadioGroup from '$lib/components/ui/radio-group';
	import { PAYMENT_METHODS, VA_BANKS } from './landing-pricing-payment.config';
	import type {
		PaymentMethodId,
		VirtualAccountBank
	} from '../../domain/entities/landing-pricing-payment.entity';

	interface Props {
		selectedMethod: PaymentMethodId;
		selectedBank: VirtualAccountBank;
	}

	let { selectedMethod = $bindable(), selectedBank = $bindable() }: Props = $props();
</script>

<section class="min-w-0">
	<h2 id="methods" class="mb-4 text-xl font-extrabold tracking-tight sm:text-2xl">
		Pilih metode pembayaran
	</h2>
	<RadioGroup.Root bind:value={selectedMethod} aria-labelledby="methods" class="gap-3">
		{#each PAYMENT_METHODS as method (method.id)}
			{@const Icon = method.icon}
			<label
				class="choice flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-4 sm:gap-4 sm:px-5"
			>
				<span
					class="grid size-10 shrink-0 place-items-center rounded-full bg-background text-primary"
				>
					<Icon class="size-5" aria-hidden="true" />
				</span>
				<span class="flex-1">
					<span class="block font-bold">{method.title}</span>
					<span class="mt-1 block text-sm text-muted-foreground">{method.description}</span>
				</span>
				<RadioGroup.Item value={method.id} aria-label={method.title} />
			</label>
		{/each}
	</RadioGroup.Root>
	{#if selectedMethod === 'va'}
		<h3 id="banks" class="mt-6 mb-3 font-bold">Pilih bank</h3>
		<RadioGroup.Root
			bind:value={selectedBank}
			aria-labelledby="banks"
			class="grid-cols-2 sm:grid-cols-4"
		>
			{#each VA_BANKS as bank (bank)}
				<label
					class="choice flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-2 py-3 text-sm font-bold"
				>
					<RadioGroup.Item value={bank} aria-label={bank} />{bank}
				</label>
			{/each}
		</RadioGroup.Root>
	{/if}
</section>

<style>
	.choice {
		background: var(--primary-foreground);
		border-color: var(--border);
	}
	.choice:hover {
		border-color: var(--muted-foreground);
	}
	.choice:has(:global([aria-checked='true'])) {
		background: color-mix(in srgb, var(--landing-gold) 15%, var(--background));
		border-color: var(--primary);
	}
</style>
