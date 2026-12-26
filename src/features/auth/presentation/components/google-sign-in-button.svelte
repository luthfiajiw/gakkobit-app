<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import { env } from '$env/dynamic/public';
	import { googleSignInUseCase } from '$dependencies/auth.dependency';
	import { capitalizeFirst } from '$lib/utils';
	import { onMount } from 'svelte';
	import { DomainError } from '../../domain/entities/auth.entity';
	import { resolveSafeRedirectPath } from '../models/auth-redirect';

	// Minimal typing for the Google Identity Services script (loaded at runtime).
	interface GoogleIdentity {
		accounts: {
			id: {
				initialize(config: {
					client_id: string;
					callback: (response: { credential?: string }) => void;
				}): void;
				renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
				prompt?: () => void;
			};
		};
	}

	const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
	const clientId = env.PUBLIC_GOOGLE_CLIENT_ID;

	let { onError }: { onError?: (message: string | null) => void } = $props();

	let width = $state(0);
	const buttonWidth = $derived(Math.min(width, 400));
	let isLoading = $state(false);
	let identity = $state.raw<GoogleIdentity['accounts']['id']>();
	let unavailable = $state(false);

	function loadScript(): Promise<void> {
		if ((window as unknown as { google?: GoogleIdentity }).google?.accounts) {
			return Promise.resolve();
		}
		return new Promise((resolveLoad, reject) => {
			let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
			if (!script) {
				script = document.createElement('script');
				script.src = SCRIPT_SRC;
				script.async = true;
				document.head.appendChild(script);
			}
			script.addEventListener('load', () => resolveLoad(), { once: true });
			script.addEventListener(
				'error',
				() => {
					script.remove();
					reject(new Error('gsi'));
				},
				{ once: true }
			);
		});
	}

	async function handleCredential(response: { credential?: string }) {
		onError?.(null);
		if (!response.credential) {
			onError?.('Login dengan Google gagal. Silakan coba lagi.');
			return;
		}
		isLoading = true;
		try {
			const result = await googleSignInUseCase.exec({ idToken: response.credential });
			const redirectPath = resolveSafeRedirectPath(page.url.searchParams.get('redirectTo'));
			const fallbackPath = result.data.role === 'Admin' ? '/admin' : '/dashboard';
			await goto(resolve((redirectPath ?? fallbackPath) as Pathname), { invalidateAll: true });
		} catch (err) {
			isLoading = false;
			onError?.(
				err instanceof DomainError
					? capitalizeFirst(err.message)
					: 'Terjadi kesalahan saat sign in dengan Google.'
			);
		}
	}

	onMount(() => {
		if (!clientId) return;
		let active = true;
		loadScript()
			.then(() => {
				if (!active) return;
				const { id } = (window as unknown as { google: GoogleIdentity }).google.accounts;
				id.initialize({ client_id: clientId, callback: handleCredential });
				identity = id;
			})
			.catch(() => (unavailable = true));
		return () => {
			active = false;
		};
	});

	function renderGoogleButton(container: HTMLElement) {
		identity?.renderButton(container, {
			type: 'standard',
			theme: 'outline',
			size: 'large',
			text: 'continue_with',
			shape: 'pill',
			locale: 'id',
			width: buttonWidth
		});
	}
</script>

{#if clientId}
	{#if unavailable}
		<p role="status" class="mb-4 text-sm text-muted-foreground">
			Google tidak dapat dimuat. Gunakan email untuk melanjutkan.
		</p>
	{:else}
		<div class="mb-4 flex min-w-0 flex-col gap-4">
			<div bind:clientWidth={width} inert={isLoading} class="flex min-h-10 w-full justify-center">
				{#if identity && buttonWidth}
					{#key buttonWidth}
						<div {@attach renderGoogleButton}></div>
					{/key}
				{/if}
			</div>
			{#if isLoading}
				<p role="status" class="text-center text-sm">Sedang masuk dengan Google…</p>
			{/if}
			<div class="flex items-center gap-3 text-xs text-muted-foreground">
				<span class="h-px flex-1 bg-border"></span>
				<span>atau</span>
				<span class="h-px flex-1 bg-border"></span>
			</div>
		</div>
	{/if}
{/if}
