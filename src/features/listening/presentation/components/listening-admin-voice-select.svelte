<script lang="ts">
	import ManagementAsyncSelect, {
		type AsyncSelectOption
	} from '$lib/components/management-async-select.svelte';
	import { LISTENING_FALLBACK_VOICES } from '../../domain/entities/listening.entity';
	import { listeningVoiceOption } from '../models/listening-voice-search';

	let {
		id,
		label,
		value,
		onValueChange,
		search
	}: {
		id: string;
		label: string;
		value: string | null | undefined;
		onValueChange: (value: string) => void;
		search: (query: string) => Promise<AsyncSelectOption[]>;
	} = $props();

	let picked = $state<AsyncSelectOption | null>(null);
	const selected = $derived.by(() => {
		if (!value) return null;
		if (picked?.value === value) return picked;
		const knownVoice = LISTENING_FALLBACK_VOICES.find((voice) => voice.name === value);
		return knownVoice ? listeningVoiceOption(knownVoice) : { value, label: value };
	});
</script>

<ManagementAsyncSelect
	{id}
	{label}
	placeholder="Cari suara..."
	value={selected}
	{search}
	onValueChange={(option) => {
		picked = option;
		onValueChange(option?.value ?? '');
	}}
/>
