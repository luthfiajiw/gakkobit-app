export interface AuthUser {
	id: string;
	email: string;
	display_name: string;
	avatar_url?: string;
	role: 'User' | 'Admin';
}

export interface AuthSession {
	id: string;
	access_token: string;
	access_token_expires_at: string;
	refresh_token: string;
	refresh_token_expires_at: string;
}

export interface StoredAuthSession {
	id: string;
	accessToken: string;
	accessTokenExpiresAt: string;
	refreshToken: string;
	refreshTokenExpiresAt: string;
}

export interface AuthState {
	user: AuthUser;
	session: StoredAuthSession;
}

export interface RefreshTokenRequest {
	grant_type: 'refresh';
	token: string;
}

export interface SignOutRequest {
	session_id: string;
}

export interface RegisterRequest {
	display_name: string;
	email: string;
	password: string;
	confirm_password: string;
}

export interface RegisterResponse {
	success: boolean;
	message: string;
}

export interface SignInRequest {
	email: string;
	password: string;
}

export interface GoogleSignInRequest {
	idToken: string;
}

export interface SignInResponse {
	success: boolean;
	message: string;
	data: {
		id: string;
		email: string;
		display_name: string;
		avatar_url?: string;
		role: 'User' | 'Admin';
	};
}

export class DomainError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'DomainError';
	}
}

export class InvalidCredentialsError extends DomainError {
	constructor(message = 'Email atau password yang Anda masukkan salah.') {
		super(message);
		this.name = 'InvalidCredentialsError';
	}
}

export class SignInNetworkError extends DomainError {
	constructor(message = 'Gagal terhubung ke server. Silakan coba lagi.') {
		super(message);
		this.name = 'SignInNetworkError';
	}
}

export class RegisterError extends DomainError {
	constructor(message = 'Terjadi kesalahan saat pendaftaran akun.') {
		super(message);
		this.name = 'RegisterError';
	}
}

export class RefreshTokenError extends DomainError {
	constructor(message = 'Gagal memperbarui session.') {
		super(message);
		this.name = 'RefreshTokenError';
	}
}

export class InvalidRefreshTokenError extends RefreshTokenError {
	constructor(message = 'Refresh token tidak valid atau sudah kedaluwarsa.') {
		super(message);
		this.name = 'InvalidRefreshTokenError';
	}
}
