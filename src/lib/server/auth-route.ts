import { setAuthState, toAuthState } from '$lib/server/auth-cookie';
import { json, type RequestEvent } from '@sveltejs/kit';

function stripSessionFromPayload(payload: unknown): Record<string, unknown> {
	if (typeof payload !== 'object' || payload === null) {
		return { success: true };
	}

	const root = payload as Record<string, unknown>;
	if (typeof root.data === 'object' && root.data !== null) {
		const { session: _session, ...safeData } = root.data as Record<string, unknown>;
		void _session;
		return { ...root, data: safeData };
	}

	const { session: _session, ...safeRoot } = root;
	void _session;
	return safeRoot;
}

export async function proxyAuthSignIn(
	{ request, fetch, cookies }: Pick<RequestEvent, 'request' | 'fetch' | 'cookies'>,
	upstreamPath: '/api/v1/auth/signin' | '/api/v1/auth/google'
): Promise<Response> {
	let response: Response;
	try {
		response = await fetch(upstreamPath, {
			method: 'POST',
			headers: {
				Accept: request.headers.get('accept') ?? 'application/json',
				'Content-Type': 'application/json'
			},
			// The API proxy validates and normalizes the request body once before forwarding.
			body: await request.text()
		});
	} catch {
		return json({ error: 'Gagal terhubung ke server. Silakan coba lagi.' }, { status: 502 });
	}

	if (!response.ok) {
		return new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers: response.headers
		});
	}

	const payload: unknown = await response.json().catch(() => null);
	const state = toAuthState(payload);
	if (!state) {
		return json({ error: 'Respons autentikasi tidak valid.' }, { status: 502 });
	}

	try {
		setAuthState(cookies, state);
	} catch {
		return json({ error: 'Gagal menyimpan sesi autentikasi.' }, { status: 500 });
	}

	return json(stripSessionFromPayload(payload), { status: response.status });
}
