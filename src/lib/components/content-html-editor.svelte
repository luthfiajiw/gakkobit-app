<script lang="ts">
	import { basicSetup } from 'codemirror';
	import { html } from '@codemirror/lang-html';
	import { EditorView, keymap } from '@codemirror/view';
	import { indentWithTab } from '@codemirror/commands';
	import {
		defaultHighlightStyle,
		HighlightStyle,
		indentUnit,
		syntaxHighlighting
	} from '@codemirror/language';
	import { tags } from '@lezer/highlight';
	import DOMPurify from 'isomorphic-dompurify';
	import * as Tabs from '$lib/components/ui/tabs';
	import { CodeXml, Eye } from '@lucide/svelte';

	interface Props {
		id: string;
		label: string;
		helpText?: string;
		value: string;
		heightClass?: string;
	}

	let {
		id,
		label,
		helpText = 'Mendukung HTML dasar (p, ul, ol, li, strong, em, table, blockquote). Konten akan disanitasi otomatis saat disimpan.',
		value = $bindable(''),
		heightClass = 'h-56'
	}: Props = $props();

	let mode = $state<'html' | 'preview'>('html');
	let editor = $state.raw<EditorView>();

	const sanitizedPreview = $derived(value.trim() ? DOMPurify.sanitize(value) : '');

	function mountEditor(host: HTMLDivElement) {
		const view = new EditorView({
			parent: host,
			doc: value,
			extensions: [
				basicSetup,
				html(),
				syntaxHighlighting(
					HighlightStyle.define([
						...defaultHighlightStyle.specs,
						{ tag: tags.tagName, color: 'var(--primary-ink)' },
						{ tag: tags.attributeName, color: 'var(--secondary-foreground)' },
						{ tag: tags.attributeValue, color: 'var(--foreground)' },
						{ tag: tags.comment, color: 'var(--muted-foreground)', fontStyle: 'italic' }
					])
				),
				indentUnit.of('  '),
				keymap.of([indentWithTab]),
				EditorView.lineWrapping,
				EditorView.contentAttributes.of({
					id,
					'aria-label': label,
					spellcheck: 'false'
				}),
				EditorView.updateListener.of((update) => {
					if (update.docChanged) {
						value = update.state.doc.toString();
					}
				}),
				EditorView.theme({
					'&': { height: '100%', color: 'var(--foreground)', backgroundColor: 'var(--card)' },
					'&.cm-focused': { outline: 'none' },
					'.cm-scroller': {
						fontFamily: 'var(--font-mono, monospace)',
						fontSize: '13px',
						lineHeight: '1.6',
						minHeight: '0',
						overflow: 'auto'
					},
					'.cm-content': { padding: '12px 0' },
					'.cm-line': { padding: '0 12px' },
					'.cm-gutters': {
						backgroundColor: 'var(--muted)',
						color: 'var(--muted-foreground)',
						borderColor: 'var(--border)'
					}
				})
			]
		});
		editor = view;
		return {
			destroy() {
				editor = undefined;
				view.destroy();
			}
		};
	}

	$effect(() => {
		const view = editor;
		const content = value;
		if (view && view.state.doc.toString() !== content.replace(/\r\n?/g, '\n')) {
			view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: content } });
		}
	});
</script>

<div class="flex flex-col gap-2">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<label for={id} class="text-sm font-medium text-foreground">{label}</label>
		<Tabs.Root bind:value={mode}>
			<Tabs.List class="h-8">
				<Tabs.Trigger value="html" class="gap-1.5 px-2.5 text-xs">
					<CodeXml class="size-3.5" aria-hidden="true" />
					HTML
				</Tabs.Trigger>
				<Tabs.Trigger value="preview" class="gap-1.5 px-2.5 text-xs">
					<Eye class="size-3.5" aria-hidden="true" />
					Pratinjau
				</Tabs.Trigger>
			</Tabs.List>
		</Tabs.Root>
	</div>

	{#if mode === 'html'}
		<div
			use:mountEditor
			class={`w-full overflow-hidden rounded-lg border focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50 ${heightClass}`}
		></div>
	{:else}
		<div
			class={`overflow-y-auto rounded-lg border bg-card p-4 text-sm leading-relaxed ${heightClass}`}
		>
			{#if sanitizedPreview}
				<div class="prose prose-sm dark:prose-invert max-w-none">
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					{@html sanitizedPreview}
				</div>
			{:else}
				<p class="text-xs text-muted-foreground">Belum ada konten untuk dipratinjau.</p>
			{/if}
		</div>
	{/if}

	{#if helpText}
		<p class="text-xs text-muted-foreground">{helpText}</p>
	{/if}
</div>
