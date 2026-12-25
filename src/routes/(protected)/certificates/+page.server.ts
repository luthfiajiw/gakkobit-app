import {
	getAvailableCertificatesUseCase,
	getCertificateEligibilityUseCase,
	getCertificatesUseCase
} from '$dependencies/certificate.dependency';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const course = url.searchParams.get('course');
	const [documents, eligibility, available] = await Promise.all([
		getCertificatesUseCase.exec().catch(() => null),
		course ? getCertificateEligibilityUseCase.exec(course).catch(() => null) : Promise.resolve(null),
		getAvailableCertificatesUseCase.exec().catch(() => [])
	]);
	return { course, documents, eligibility, available };
};
