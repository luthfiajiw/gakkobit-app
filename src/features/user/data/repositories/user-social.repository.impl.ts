import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { PublicProfile, SocialSettings } from '../../domain/entities/user-social.entity';

export const socialRepository = {
	settings: () => v4Request<SocialSettings>('/user/social-settings'),
	save: (form: SocialSettings) =>
		v4Request<SocialSettings>('/user/social-settings', jsonRequest('PUT', form)),
	profile: (username: string) =>
		v4Request<PublicProfile>(`/profiles/${encodeURIComponent(username)}`)
};
