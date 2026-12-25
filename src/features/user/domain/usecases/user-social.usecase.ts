import type { PublicProfile, SocialSettings } from '../entities/user-social.entity';
import type { UserSocialRepository } from '../repositories/user-social.repository';

export class GetUserSocialSettingsUseCase {
	constructor(private readonly repository: UserSocialRepository) {}
	exec(): Promise<SocialSettings> {
		return this.repository.getSettings();
	}
}

export class UpdateUserSocialSettingsUseCase {
	constructor(private readonly repository: UserSocialRepository) {}
	exec(form: SocialSettings): Promise<SocialSettings> {
		return this.repository.saveSettings(form);
	}
}

export class GetPublicUserProfileUseCase {
	constructor(private readonly repository: UserSocialRepository) {}
	exec(username: string): Promise<PublicProfile> {
		return this.repository.getPublicProfile(username);
	}
}
