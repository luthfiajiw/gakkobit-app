<script lang="ts">
	import { Input } from '$lib/components/ui/input';

	let { maxLength, onImport }: { maxLength: number; onImport: (text: string) => void } = $props();
	let error = $state('');
	let loading = $state(false);

	async function importText(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		loading = true;
		error = '';
		try {
			if (!/\.(txt|md|csv)$/i.test(file.name))
				throw new Error('Gunakan dokumen TXT, Markdown, atau CSV.');
			if (file.size > maxLength * 4 + 3) throw new Error(`Teks maksimal ${maxLength} karakter.`);
			const text = new TextDecoder('utf-8', { fatal: true })
				.decode(await file.arrayBuffer())
				.trim();
			if (!text || text.includes('\0'))
				throw new Error('Dokumen tidak berisi teks yang dapat dibaca.');
			if (text.length > maxLength) throw new Error(`Teks maksimal ${maxLength} karakter.`);
			onImport(text);
		} catch (cause) {
			error =
				cause instanceof TypeError
					? 'Simpan dokumen dalam format teks UTF-8.'
					: cause instanceof Error
						? cause.message
						: 'Gagal membaca dokumen.';
		} finally {
			input.value = '';
			loading = false;
		}
	}
</script>

<label class="grid gap-1 text-sm">
	Impor teks UTF-8 (TXT, Markdown, CSV)
	<Input type="file" accept=".txt,.md,.csv" disabled={loading} onchange={importText} />
</label>
{#if error}<p role="alert" class="text-sm text-destructive">{error}</p>{/if}
