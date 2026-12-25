import { error, redirect, type ServerLoadEvent } from '@sveltejs/kit';
import {
	getListeningAdminSetUseCase,
	listListeningAdminSetsUseCase
} from '$dependencies/listening.dependency';
import { HttpError } from '$lib/http/http-error';
import { parsePaginationParams } from '$lib/models/pagination.model';

async function listeningAdminLoad<T>(work: () => Promise<T>): Promise<T> {
	try {
		return await work();
	} catch (cause) {
		if (cause instanceof HttpError) {
			if (cause.status === 401) redirect(303, '/signin');
			if (cause.status === 403) error(403, cause.message);
			if (cause.status === 404) error(404, cause.message);
			error(cause.status, cause.message);
		}
		error(500, 'Gagal memuat data admin choukai.');
	}
}

export function loadListeningAdminList(event: ServerLoadEvent) {
	event.depends('listening:admin-list');
	const params = parsePaginationParams(event.url);
	const level = event.url.searchParams.get('level') || undefined;
	const type = event.url.searchParams.get('type') || undefined;
	const status = event.url.searchParams.get('status') || 'all';
	return listeningAdminLoad(async () => {
		const res = await listListeningAdminSetsUseCase.exec({
			...params,
			level,
			type,
			status
		});
		return {
			items: res.items,
			meta: res.meta
		};
	});
}

export function loadListeningAdminEditor(id: string) {
	return listeningAdminLoad(async () => {
		if (id === 'new') {
			const res = await listListeningAdminSetsUseCase.exec({
				page: 1,
				limit: 100,
				status: 'all'
			});
			const nextOrder = Math.max(0, ...res.items.map((item) => item.order_index)) + 1;
			return { detail: null, nextOrder };
		}
		const detail = await getListeningAdminSetUseCase.exec(id);
		return { detail, nextOrder: detail.order_index };
	});
}
