import { error, redirect } from '@sveltejs/kit';
import {
	getJlptMockPackageUseCase
} from '$dependencies/jlpt.dependency';
import { JlptApiError } from '$features/jlpt/domain/entities/jlpt.entity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	try {
		const pkg = await getJlptMockPackageUseCase.exec(params.id);
		return { pkg };
	} catch (cause) {
		if (cause instanceof JlptApiError) {
			if (cause.status === 401) redirect(303, '/signin');
			if (cause.status === 404) error(404, cause.message);
			error(cause.status, cause.message);
		}
		error(500, 'Gagal memuat detail paket simulasi JLPT.');
	}
};
