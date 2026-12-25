import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { PublicProfile, SocialSettings } from '../../domain/entities/user-social.entity';
import type { UserSocialRepository } from '../../domain/repositories/user-social.repository';

export class UserSocialRepositoryImpl implements UserSocialRepository {
	constructor(private readonly fetcher: typeof fetch) {}

	getSettings(): Promise<SocialSettings> {
		return v4Request<SocialSettings>('/user/social-settings', undefined, this.fetcher);
	}

	saveSettings(form: SocialSettings): Promise<SocialSettings> {
		return v4Request<SocialSettings>(
			'/user/social-settings',
			jsonRequest('PUT', form),
			this.fetcher
		);
	}

	getPublicProfile(username: string): Promise<PublicProfile> {
		return v4Request<PublicProfile>(
			`/profiles/${encodeURIComponent(username)}`,
			undefined,
			this.fetcher
		);
	}
}
