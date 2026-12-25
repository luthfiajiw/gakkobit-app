import { error, redirect } from '@sveltejs/kit';
import {
	getGrammarTopicDetailUseCase
} from '$dependencies/grammar.dependency';
import { HttpError } from '$lib/http/http-error';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	try {
		const topic = await getGrammarTopicDetailUseCase.exec(params.id);
		return { topic };
	} catch (cause) {
		if (cause instanceof HttpError) {
			if (cause.status === 401) redirect(303, '/signin');
			if (cause.status === 404) error(404, 'Bab tata bahasa tidak ditemukan.');
			if (cause.status === 403) error(403, cause.message);
			error(cause.status, cause.message);
		}
		error(500, 'Gagal memuat detail bab tata bahasa.');
	}
};
