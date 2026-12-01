import type { UserProfileRepository } from '../repositories/user-profile.repository';
import type {
	UpdatePreferencesPayload,
	UserLearningPreferences
} from '../entities/user-profile.entity';

export class UpdateUserPreferencesUseCase {
	constructor(private readonly repo: UserProfileRepository) {}

	exec(payload: UpdatePreferencesPayload): Promise<UserLearningPreferences> {
		return this.repo.updatePreferences(payload);
	}
}
