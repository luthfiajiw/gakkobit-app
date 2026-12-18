import type { PageServerLoad } from './$types';
import { certificateRepository } from '$features/certificate/data/repositories/certificate.repository.impl';

export const load: PageServerLoad = async ({ url }) => {
	const course = url.searchParams.get('course');
	const [documents, eligibility, available] = await Promise.all([
		certificateRepository.list().catch(() => null),
		course ? certificateRepository.eligibility(course).catch(() => null) : Promise.resolve(null),
		certificateRepository.available().catch(() => [])
	]);
	return { course, documents, eligibility, available };
};
