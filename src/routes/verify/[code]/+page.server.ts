import { verifyCertificateUseCase } from '$dependencies/certificate.dependency';
import { HttpError } from '$lib/http/http-error';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	setHeaders({
		'cache-control': 'no-store',
		'x-robots-tag': 'noindex, nofollow',
		'referrer-policy': 'no-referrer'
	});
	try {
		return { result: await verifyCertificateUseCase.exec(params.code), failure: null };
	} catch (cause) {
		const status = cause instanceof HttpError ? cause.status : 500;
		return { result: null, failure: status };
	}
};
