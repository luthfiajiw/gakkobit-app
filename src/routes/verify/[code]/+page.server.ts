import { V4RequestError } from '$lib/api/v4-request';
import { certificateRepository } from '$features/certificate/data/repositories/certificate.repository.impl';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	setHeaders({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' });
	try {
		return { result: await certificateRepository.verify(params.code), failure: null };
	} catch (cause) {
		const status = cause instanceof V4RequestError ? cause.status : 500;
		return { result: null, failure: status };
	}
};
