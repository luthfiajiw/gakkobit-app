import { error, redirect, type ServerLoadEvent } from '@sveltejs/kit';
import {
	getReadingAdminDetailUseCase,
	listReadingAdminUseCase
} from '$dependencies/reading.dependency';
import { HttpError } from '$lib/http/http-error';
import { parsePaginationParams } from '$lib/models/pagination.model';

async function readingAdminLoad<T>(work: () => Promise<T>): Promise<T> {
	try {
		return await work();
	} catch (cause) {
		if (cause instanceof HttpError) {
			if (cause.status === 401) redirect(303, '/signin');
			if (cause.status === 403) error(403, cause.message);
			if (cause.status === 404) error(404, cause.message);
			error(cause.status, cause.message);
		}
		error(500, 'Gagal memuat data admin dokkai.');
	}
}

export function loadReadingAdminList(event: ServerLoadEvent) {
	event.depends('reading:admin-list');
	const params = parsePaginationParams(event.url);
	const level = event.url.searchParams.get('level') || undefined;
	const status = event.url.searchParams.get('status') || 'all';
	return readingAdminLoad(async () => {
		const res = await listReadingAdminUseCase.exec({
			...params,
			level,
			status
		});
		return {
			items: res.items,
			meta: res.meta
		};
	});
}

export function loadReadingAdminEditor(id: string) {
	return readingAdminLoad(async () => {
		if (id === 'new') {
			const res = await listReadingAdminUseCase.exec({ page: 1, limit: 100, status: 'all' });
			const nextOrder = Math.max(0, ...res.items.map((item) => item.order_index)) + 1;
			return { detail: null, nextOrder };
		}
		const detail = await getReadingAdminDetailUseCase.exec(id);
		return { detail, nextOrder: detail.order_index };
	});
}
