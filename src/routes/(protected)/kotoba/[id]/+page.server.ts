import {
	getSrsTopicStatusUseCase
} from '$dependencies/srs.dependency';
import { loadKotobaDetail } from '$features/kotoba/presentation/server/kotoba-loaders';
import type { SrsTopicEnrollmentStatus } from '$features/srs/domain/entities/srs.entity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const [detail, srsStatus] = await Promise.all([
		loadKotobaDetail(params.id),
		getSrsTopicStatusUseCase.exec(params.id).catch((): SrsTopicEnrollmentStatus | null => null)
	]);

	return {
		...detail,
		srsStatus
	};
};
