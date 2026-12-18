import { error } from '@sveltejs/kit';
import { V4RequestError } from '$lib/api/v4-request';
import { socialRepository } from '$features/user/data/repositories/user-social.repository.impl';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	setHeaders({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });
	try {
		return { profile: await socialRepository.profile(params.username) };
	} catch (cause) {
		if (cause instanceof V4RequestError && cause.status === 404) error(404, 'Profil tidak ditemukan.');
		error(502, 'Profil belum dapat dimuat.');
	}
};
