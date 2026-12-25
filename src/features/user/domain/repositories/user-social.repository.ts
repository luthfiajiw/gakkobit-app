import type { PublicProfile, SocialSettings } from '../entities/user-social.entity';

export interface UserSocialRepository {
	getSettings(): Promise<SocialSettings>;
	saveSettings(form: SocialSettings): Promise<SocialSettings>;
	getPublicProfile(username: string): Promise<PublicProfile>;
}
