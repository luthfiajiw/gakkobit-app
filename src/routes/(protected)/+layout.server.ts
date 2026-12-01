import { redirect } from '@sveltejs/kit';
import { srsRepository } from '$dependencies/srs.dependency';
import type { SrsSummary } from '$features/srs/domain/entities/srs.entity';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.session || !locals.user) {
		redirect(303, '/signin');
	}

	let srsSummary: SrsSummary | null = null;
	try {
		srsSummary = await srsRepository.getSummary();
	} catch {
		srsSummary = null;
	}

	return {
		user: locals.user,
		srsSummary
	};
};
