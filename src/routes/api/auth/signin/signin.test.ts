import { describe, expect, it, vi } from 'vitest';
import { POST } from './+server';
import { POST as proxy } from '../../v1/[...path]/+server';
import { AuthSource } from '$features/auth/data/sources/auth.source';
import { AuthRepositoryImpl } from '$features/auth/data/repositories/auth.repository.impl';
import { SignInUseCase } from '$features/auth/domain/usecases/sign-in.usecase';
import * as validation from '$lib/server/validation';

const setAuthState = vi.hoisted(() => vi.fn());
const toAuthState = vi.hoisted(() => vi.fn());

vi.mock('$env/dynamic/private', () => ({ env: { API_BASE_URL: 'https://api.example.test/api/' } }));

vi.mock('$lib/server/auth-cookie', () => ({
	setAuthState,
	toAuthState
}));

function invoke(body: string, upstream: typeof globalThis.fetch) {
	const fetch: typeof globalThis.fetch = async (path, init) => {
		const url = new URL(String(path), 'https://app.example.test');
		return proxy({
			url,
			request: new Request(url, init),
			fetch: upstream
		} as Parameters<typeof proxy>[0]);
	};
	return POST({
		request: new Request('https://app.example.test/api/auth/signin', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body
		}),
		fetch,
		cookies: {}
	} as Parameters<typeof POST>[0]);
}

describe('sign-in request validation', () => {
	it('validates once across the usecase, source, sign-in handler and API proxy', async () => {
		const parse = vi.spyOn(validation, 'parseRequest');
		const upstream = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValue(Response.json({ error: 'Credentials rejected' }, { status: 401 }));
		const fetch: typeof globalThis.fetch = async (_path, init) =>
			invoke(String(init?.body), upstream);
		const useCase = new SignInUseCase(new AuthRepositoryImpl(new AuthSource(fetch)));
		try {
			await expect(
				useCase.exec({ email: ' user@example.com ', password: 'password123' })
			).rejects.toThrow('Credentials rejected');
			expect(parse).toHaveBeenCalledOnce();
			expect(upstream).toHaveBeenCalledOnce();
			expect(
				JSON.parse(new TextDecoder().decode(upstream.mock.calls[0][1]?.body as ArrayBuffer))
			).toEqual({
				email: 'user@example.com',
				password: 'password123'
			});
		} finally {
			parse.mockRestore();
		}
	});

	it.each([
		'{',
		'null',
		'[]',
		JSON.stringify({ email: 'invalid', password: 'password123' }),
		JSON.stringify({ email: 42, password: 'password123' }),
		JSON.stringify({ email: 'user@example.com', password: 'short' })
	])('returns 400 for invalid input %# without sending credentials upstream', async (body) => {
		const fetch = vi.fn<typeof globalThis.fetch>();
		const response = await invoke(body, fetch);
		expect(response.status).toBe(400);
		expect(fetch).not.toHaveBeenCalled();
	});

	it('normalizes email, preserves password whitespace and sends only credential fields', async () => {
		const fetch = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValue(Response.json({ error: 'Credentials rejected' }, { status: 401 }));
		const response = await invoke(
			JSON.stringify({
				email: ' user@example.com ',
				password: ' password123 ',
				role: 'Admin'
			}),
			fetch
		);
		expect(response.status).toBe(401);
		expect(
			JSON.parse(new TextDecoder().decode(fetch.mock.calls[0][1]?.body as ArrayBuffer))
		).toEqual({
			email: 'user@example.com',
			password: ' password123 '
		});
	});

	it('stores auth cookie and strips session tokens from the browser JSON response', async () => {
		setAuthState.mockReset();
		toAuthState.mockReturnValueOnce({
			user: { id: 'u1', email: 'user@example.com', display_name: 'User', role: 'User' },
			session: {
				id: 's1',
				accessToken: 'secret-access',
				accessTokenExpiresAt: '2099-01-01T00:00:00Z',
				refreshToken: 'secret-refresh',
				refreshTokenExpiresAt: '2099-02-01T00:00:00Z'
			}
		});
		const upstream = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
			Response.json({
				success: true,
				message: 'Sign in berhasil.',
				data: {
					id: 'u1',
					email: 'user@example.com',
					display_name: 'User',
					role: 'User',
					session: {
						id: 's1',
						access_token: 'secret-access',
						access_token_expires_at: '2099-01-01T00:00:00Z',
						refresh_token: 'secret-refresh',
						refresh_token_expires_at: '2099-02-01T00:00:00Z'
					}
				}
			})
		);

		const response = await invoke(
			JSON.stringify({ email: 'user@example.com', password: 'password123' }),
			upstream
		);
		expect(response.status).toBe(200);
		expect(setAuthState).toHaveBeenCalledOnce();
		const body = await response.json();
		expect(body).toEqual({
			success: true,
			message: 'Sign in berhasil.',
			data: {
				id: 'u1',
				email: 'user@example.com',
				display_name: 'User',
				role: 'User'
			}
		});
		expect(body.data.session).toBeUndefined();
	});

	it('returns 500 JSON error when storing the auth cookie throws', async () => {
		toAuthState.mockReturnValueOnce({ user: {}, session: {} });
		setAuthState.mockImplementationOnce(() => {
			throw new Error('AUTH_SECRET belum dikonfigurasi.');
		});
		const upstream = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValue(Response.json({ success: true, data: { id: 'u1', session: {} } }));

		const response = await invoke(
			JSON.stringify({ email: 'user@example.com', password: 'password123' }),
			upstream
		);
		expect(response.status).toBe(500);
		expect(await response.json()).toEqual({ error: 'Gagal menyimpan sesi autentikasi.' });
	});
});
