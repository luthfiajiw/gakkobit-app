import { describe, expect, it, vi } from 'vitest';
import {
	InvalidCredentialsError,
	SignInNetworkError
} from '../../domain/entities/auth.entity';
import { AuthSource } from './auth.source';

describe('AuthSource', () => {
	it('sends credentials unchanged and exposes validation errors returned by the server', async () => {
		const fetch = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValue(Response.json({ error: 'Format email tidak valid.' }, { status: 400 }));
		const credentials = { email: ' invalid ', password: 'password' };
		await expect(new AuthSource(fetch).signIn(credentials)).rejects.toThrow(
			'Format email tidak valid.'
		);
		expect(fetch).toHaveBeenCalledOnce();
		expect(fetch.mock.calls[0][1]?.body).toBe(JSON.stringify(credentials));
	});

	it('handles a non-JSON gateway failure as a domain network error', async () => {
		const fetch = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValue(new Response('Bad gateway', { status: 502 }));
		await expect(
			new AuthSource(fetch).signIn({ email: 'user@example.test', password: 'password' })
		).rejects.toBeInstanceOf(SignInNetworkError);
	});
	const credentials = {
		email: 'user@example.com',
		password: 'password123'
	};

	it('calls the SvelteKit sign-in endpoint and returns its DTO', async () => {
		const responseData = {
			success: true,
			message: 'Sign in berhasil.',
			data: {
				id: 'user-1',
				email: 'user@example.com',
				display_name: 'User',
				role: 'User'
			}
		};
		const mockFetch = vi.fn().mockResolvedValue(
			new Response(JSON.stringify(responseData), {
				status: 200,
				headers: { 'Content-Type': 'application/json' }
			})
		);
		const service = new AuthSource(mockFetch);

		const result = await service.signIn(credentials);

		expect(mockFetch).toHaveBeenCalledWith('/api/auth/signin', {
			method: 'POST',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(credentials)
		});

		expect(result).toEqual(responseData);
	});

	it.each([400, 401])(
		'throws InvalidCredentialsError with the response message on status %i',
		async (status) => {
			const errorMessage = 'Email atau password salah.';
			const mockFetch = vi.fn().mockResolvedValue(
				new Response(JSON.stringify({ error: errorMessage }), {
					status,
					headers: { 'Content-Type': 'application/json' }
				})
			);
			const service = new AuthSource(mockFetch);
			const result = service.signIn(credentials);

			await expect(result).rejects.toBeInstanceOf(InvalidCredentialsError);
			await expect(result).rejects.toThrow(errorMessage);
			expect(mockFetch).toHaveBeenCalledOnce();
		}
	);

	it('does not report an upstream routing error as invalid credentials', async () => {
		const errorMessage = 'Endpoint signin tidak ditemukan di server autentikasi.';
		const mockFetch = vi.fn().mockResolvedValue(
			new Response(JSON.stringify({ error: errorMessage }), {
				status: 404,
				headers: { 'Content-Type': 'application/json' }
			})
		);
		const service = new AuthSource(mockFetch);

		const result = service.signIn(credentials);

		await expect(result).rejects.toBeInstanceOf(SignInNetworkError);
		await expect(result).rejects.toThrow(errorMessage);
	});

	describe('register', () => {
		const registerPayload = {
			display_name: 'Test User',
			email: 'test@example.com',
			password: 'password123',
			confirm_password: 'password123'
		};

		it('calls /api/v1/auth/register and returns response DTO on success', async () => {
			const responseData = {
				success: true,
				message: 'akun baru berhasil dibuat'
			};
			const mockFetch = vi.fn().mockResolvedValue(
				new Response(JSON.stringify(responseData), {
					status: 201,
					headers: { 'Content-Type': 'application/json' }
				})
			);
			const service = new AuthSource(mockFetch);

			const result = await service.register(registerPayload);

			expect(mockFetch).toHaveBeenCalledWith('/api/v1/auth/register', {
				method: 'POST',
				headers: {
					Accept: 'application/json',
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(registerPayload)
			});
			expect(result).toEqual(responseData);
		});

		it('throws DomainError with server message when registration fails', async () => {
			const mockFetch = vi.fn().mockResolvedValue(
				new Response(JSON.stringify({ success: false, error: 'email sudah terdaftar' }), {
					status: 400,
					headers: { 'Content-Type': 'application/json' }
				})
			);
			const service = new AuthSource(mockFetch);

			await expect(service.register(registerPayload)).rejects.toThrow('email sudah terdaftar');
		});

		it('throws SignInNetworkError on network failure', async () => {
			const mockFetch = vi.fn().mockRejectedValue(new Error('Network error'));
			const service = new AuthSource(mockFetch);

			await expect(service.register(registerPayload)).rejects.toBeInstanceOf(SignInNetworkError);
		});
	});
});
