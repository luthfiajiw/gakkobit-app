import { requestJson } from '$lib/http/request-json';
import type { UserAdminRole, UserAdminRecord } from '../../domain/entities/user-admin.entity';
import type {
	PaginatedResult,
	PaginationMeta,
	PaginationQueryOptions
} from '$lib/models/pagination.model';
import { defaultPaginationMeta } from '$lib/models/pagination.model';
import type {
	UserProfileData,
	UserLearningPreferences,
	UpdateProfilePayload,
	UpdatePreferencesPayload,
	ChangePasswordPayload,
	LinkGooglePayload,
	UnlinkGooglePayload,
	VerifyLinkGoogleCodePayload,
	VerifyLinkGoogleCodeResult
} from '../../domain/entities/user-profile.entity';
import type { AuthUser } from '$features/auth/domain/entities/auth.entity';

type ApiPayload<T> = { data: T; error?: string; message?: string };

export class UserSource {
	constructor(private readonly fetcher: typeof fetch) {}

	private adminRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
		return requestJson<T>(
			this.fetcher,
			`/api/v1/admin${path}`,
			options,
			'Operasi admin gagal. Silakan coba lagi.'
		);
	}

	private userRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
		return requestJson<T>(this.fetcher, `/api/v1/user${path}`, options);
	}

	async getAdminUsers(
		options?: PaginationQueryOptions & { role?: string }
	): Promise<PaginatedResult<UserAdminRecord>> {
		const searchParams = new URLSearchParams();
		if (options?.page) searchParams.set('page', String(options.page));
		if (options?.limit) searchParams.set('limit', String(options.limit));
		if (options?.search) searchParams.set('search', options.search);
		if (options?.role) searchParams.set('role', options.role);
		const qs = searchParams.toString();
		const path = `/users${qs ? `?${qs}` : ''}`;
		const res = await this.adminRequest<ApiPayload<UserAdminRecord[]> & { meta?: PaginationMeta }>(
			path
		);
		const items = res.data ?? [];
		const meta =
			res.meta ?? defaultPaginationMeta(items.length, options?.limit ?? 10, options?.page ?? 1);
		return { items, meta };
	}

	async changeAdminRole(userId: string, role: UserAdminRole): Promise<void> {
		await this.adminRequest(`/users/${encodeURIComponent(userId)}/role`, {
			method: 'PATCH',
			body: JSON.stringify({ role })
		});
	}

	async deleteAdminUser(userId: string): Promise<void> {
		await this.adminRequest(`/users/${encodeURIComponent(userId)}`, {
			method: 'DELETE'
		});
	}

	async getProfile(): Promise<UserProfileData> {
		return (await this.userRequest<ApiPayload<UserProfileData>>('/profile')).data;
	}

	async updateProfile(payload: UpdateProfilePayload): Promise<AuthUser> {
		return (
			await this.userRequest<ApiPayload<AuthUser>>('/profile', {
				method: 'PATCH',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async updatePreferences(payload: UpdatePreferencesPayload): Promise<UserLearningPreferences> {
		return (
			await this.userRequest<ApiPayload<UserLearningPreferences>>('/preferences', {
				method: 'PATCH',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async changePassword(payload: ChangePasswordPayload): Promise<void> {
		await this.userRequest('/password', {
			method: 'POST',
			body: JSON.stringify(payload)
		});
	}

	async requestLinkGoogleCode(): Promise<void> {
		await this.userRequest('/link-google/request-code', {
			method: 'POST'
		});
	}

	async verifyLinkGoogleCode(
		payload: VerifyLinkGoogleCodePayload
	): Promise<VerifyLinkGoogleCodeResult> {
		return (
			await this.userRequest<ApiPayload<VerifyLinkGoogleCodeResult>>('/link-google/verify-code', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async linkGoogle(payload: LinkGooglePayload): Promise<void> {
		await this.userRequest('/link-google', {
			method: 'POST',
			body: JSON.stringify(payload)
		});
	}

	async unlinkGoogle(payload: UnlinkGooglePayload): Promise<void> {
		await this.userRequest('/unlink-google', {
			method: 'POST',
			body: JSON.stringify(payload)
		});
	}

	async revokeOtherSessions(): Promise<void> {
		await this.userRequest('/sessions/other', {
			method: 'DELETE'
		});
	}
}
