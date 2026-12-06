import { error, redirect, type ServerLoadEvent } from '@sveltejs/kit';
import { kanjiAdminRepository } from '$dependencies/kanji.dependency';
import { HttpError } from '$lib/http/http-error';
import { parsePaginationParams } from '$lib/models/pagination.model';

async function kanjiAdminLoad<T>(work: () => Promise<T>): Promise<T> {
	try {
		return await work();
	} catch (cause) {
		if (cause instanceof HttpError) {
			if (cause.status === 401) redirect(303, '/signin');
			if (cause.status === 403) error(403, cause.message);
			if (cause.status === 404) error(404, cause.message);
			error(cause.status, cause.message);
		}
		error(500, 'Gagal memuat data admin kanji.');
	}
}

export function loadKanjiAdminList(event: ServerLoadEvent) {
	event.depends('kanji:admin-list');
	const params = parsePaginationParams(event.url);
	const level = event.url.searchParams.get('level') || undefined;
	const status = event.url.searchParams.get('status') || 'all';
	return kanjiAdminLoad(async () => {
		const result = await kanjiAdminRepository.listAdmin({
			...params,
			level,
			status
		});
		return {
			items: result.items,
			meta: result.meta
		};
	});
}

export function loadKanjiAdminEditor(id: string) {
	return kanjiAdminLoad(async () => {
		const [detail, radicals] = await Promise.all([
			kanjiAdminRepository.getAdminDetail(id),
			kanjiAdminRepository.listRadicals()
		]);
		return { detail, radicals };
	});
}

export function loadKanjiAdminRadicals() {
	return kanjiAdminLoad(async () => {
		const radicals = await kanjiAdminRepository.listRadicals();
		return { radicals };
	});
}
