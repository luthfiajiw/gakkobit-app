import {
	ChangeUserAdminRoleUseCase,
	DeleteUserAdminUseCase
} from '$features/user/domain/usecases/user-admin-role.usecase';
import { GetUserAdminListUseCase } from '$features/user/domain/usecases/user-admin-list.usecase';
import { GetUserProfileUseCase } from '$features/user/domain/usecases/get-user-profile.usecase';
import { UpdateUserProfileUseCase } from '$features/user/domain/usecases/update-user-profile.usecase';
import { UpdateUserPreferencesUseCase } from '$features/user/domain/usecases/update-user-preferences.usecase';
import { ChangeUserPasswordUseCase } from '$features/user/domain/usecases/change-user-password.usecase';
import { RequestLinkGoogleCodeUseCase } from '$features/user/domain/usecases/request-link-google-code.usecase';
import { VerifyLinkGoogleCodeUseCase } from '$features/user/domain/usecases/verify-link-google-code.usecase';
import { LinkUserGoogleUseCase } from '$features/user/domain/usecases/link-user-google.usecase';
import { UnlinkUserGoogleUseCase } from '$features/user/domain/usecases/unlink-user-google.usecase';
import { RevokeOtherSessionsUseCase } from '$features/user/domain/usecases/revoke-other-sessions.usecase';
import {
	GetPublicUserProfileUseCase,
	GetUserSocialSettingsUseCase,
	UpdateUserSocialSettingsUseCase
} from '$features/user/domain/usecases/user-social.usecase';
import { requestFetch } from '#request-fetch';
import { UserSource } from '$features/user/data/sources/user.source';
import { UserRepositoryImpl } from '$features/user/data/repositories/user.repository.impl';
import { UserSocialRepositoryImpl } from '$features/user/data/repositories/user-social.repository.impl';

const userRepository = new UserRepositoryImpl(new UserSource(requestFetch));
const userSocialRepository = new UserSocialRepositoryImpl(requestFetch);

export const getUserAdminListUseCase = new GetUserAdminListUseCase(userRepository);
export const changeUserAdminRoleUseCase = new ChangeUserAdminRoleUseCase(userRepository);
export const deleteUserAdminUseCase = new DeleteUserAdminUseCase(userRepository);

export const getUserProfileUseCase = new GetUserProfileUseCase(userRepository);
export const updateUserProfileUseCase = new UpdateUserProfileUseCase(userRepository);
export const updateUserPreferencesUseCase = new UpdateUserPreferencesUseCase(userRepository);
export const changeUserPasswordUseCase = new ChangeUserPasswordUseCase(userRepository);
export const requestLinkGoogleCodeUseCase = new RequestLinkGoogleCodeUseCase(userRepository);
export const verifyLinkGoogleCodeUseCase = new VerifyLinkGoogleCodeUseCase(userRepository);
export const linkUserGoogleUseCase = new LinkUserGoogleUseCase(userRepository);
export const unlinkUserGoogleUseCase = new UnlinkUserGoogleUseCase(userRepository);
export const revokeOtherSessionsUseCase = new RevokeOtherSessionsUseCase(userRepository);

export const getUserSocialSettingsUseCase = new GetUserSocialSettingsUseCase(userSocialRepository);
export const updateUserSocialSettingsUseCase = new UpdateUserSocialSettingsUseCase(
	userSocialRepository
);
export const getPublicUserProfileUseCase = new GetPublicUserProfileUseCase(userSocialRepository);
