import { error, redirect, type ServerLoadEvent } from '@sveltejs/kit';
import { listeningAdminRepository } from '$dependencies/listening.dependency';
import { LISTENING_FALLBACK_VOICES } from '$features/listening/domain/entities/listening.entity';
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
		const res = await listeningAdminRepository.listAdminSets({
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
		const voicesRaw = await listeningAdminRepository.listVoices().catch(() => []);
		const voices = voicesRaw.length > 0 ? voicesRaw : [...LISTENING_FALLBACK_VOICES];

		if (id === 'new') {
			const res = await listeningAdminRepository.listAdminSets({
				page: 1,
				limit: 100,
				status: 'all'
			});
			const nextOrder = Math.max(0, ...res.items.map((item) => item.order_index)) + 1;
			return { detail: null, nextOrder, voices };
		}
		const detail = await listeningAdminRepository.getAdminSet(id);
		return { detail, nextOrder: detail.order_index, voices };
	});
}
