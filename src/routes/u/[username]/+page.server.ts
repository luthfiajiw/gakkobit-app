import { getPublicUserProfileUseCase } from '$dependencies/user.dependency';
import { HttpError } from '$lib/http/http-error';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	setHeaders({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });
	try {
		return { profile: await getPublicUserProfileUseCase.exec(params.username) };
	} catch (cause) {
		if (cause instanceof HttpError && cause.status === 404) error(404, 'Profil tidak ditemukan.');
		error(502, 'Profil belum dapat dimuat.');
	}
};
