import { error, redirect } from '@sveltejs/kit';
import {
	getListeningSetOverviewUseCase
} from '$dependencies/listening.dependency';
import { ListeningApiError } from '$features/listening/domain/entities/listening.entity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	try {
		const overview = await getListeningSetOverviewUseCase.exec(params.id);
		return { overview };
	} catch (cause) {
		if (cause instanceof ListeningApiError) {
			if (cause.status === 401) redirect(303, '/signin');
			if (cause.status === 403) error(403, cause.message);
			if (cause.status === 404) error(404, cause.message);
			error(cause.status, cause.message);
		}
		error(500, 'Gagal memuat set choukai.');
	}
};
