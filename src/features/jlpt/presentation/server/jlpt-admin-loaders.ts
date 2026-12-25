import { error, redirect, type ServerLoadEvent } from '@sveltejs/kit';
import {
	getJlptAdminPackageUseCase,
	getJlptAdminQuestionUseCase,
	getJlptAdminStimulusGroupUseCase,
	listJlptAdminPackagesUseCase,
	listJlptAdminQuestionsUseCase,
	listJlptAdminStimulusGroupsUseCase
} from '$dependencies/jlpt.dependency';
import {
	type JlptAdminPackageDetail,
	type JlptAdminQuestionDetail
} from '$features/jlpt/domain/entities/jlpt.entity';
import { HttpError } from '$lib/http/http-error';
import { parsePaginationParams } from '$lib/models/pagination.model';

async function jlptAdminLoad<T>(work: () => Promise<T>): Promise<T> {
	try {
		return await work();
	} catch (cause) {
		if (cause instanceof HttpError) {
			if (cause.status === 401) redirect(303, '/signin');
			if (cause.status === 403) error(403, cause.message);
			if (cause.status === 404) error(404, cause.message);
			error(cause.status, cause.message);
		}
		error(500, 'Gagal memuat data admin JLPT.');
	}
}

export function loadJlptAdminQuestions(event: ServerLoadEvent) {
	event.depends('jlpt:admin-questions');
	const params = parsePaginationParams(event.url);
	const level = event.url.searchParams.get('level') || undefined;
	const section = event.url.searchParams.get('section') || undefined;
	const mondai_type = event.url.searchParams.get('mondai_type') || undefined;
	const usage = event.url.searchParams.get('usage') || undefined;

	return jlptAdminLoad(async () => {
		const res = await listJlptAdminQuestionsUseCase.exec({
			...params,
			level,
			section,
			mondai_type,
			usage
		});
		return {
			items: res.items,
			meta: res.meta,
			filters: {
				level: level ?? '',
				section: section ?? '',
				mondai_type: mondai_type ?? '',
				usage: usage ?? '',
				search: params.search ?? ''
			}
		};
	});
}

export function loadJlptAdminQuestionEditor(id: string) {
	return jlptAdminLoad(async () => {
		const detail: JlptAdminQuestionDetail | null =
			id === 'new' ? null : await getJlptAdminQuestionUseCase.exec(id);
		let stimulusTitle = detail?.stimulus_group_title ?? null;
		if (!stimulusTitle && detail?.stimulus_group_id) {
			try {
				stimulusTitle = (await getJlptAdminStimulusGroupUseCase.exec(detail.stimulus_group_id))
					.title;
			} catch (cause) {
				if (!(cause instanceof HttpError && cause.status === 404)) throw cause;
			}
		}
		return { detail, stimulusTitle };
	});
}

export function loadJlptAdminStimulusGroups(event: ServerLoadEvent) {
	event.depends('jlpt:admin-stimulus-groups');
	const params = parsePaginationParams(event.url);
	const level = event.url.searchParams.get('level') || undefined;
	const section = event.url.searchParams.get('section') || undefined;

	return jlptAdminLoad(async () => {
		const res = await listJlptAdminStimulusGroupsUseCase.exec({ ...params, level, section });
		return {
			items: res.items,
			meta: res.meta,
			filters: {
				level: level ?? '',
				section: section ?? '',
				search: params.search ?? ''
			}
		};
	});
}

export function loadJlptAdminPackages(event: ServerLoadEvent) {
	event.depends('jlpt:admin-packages');
	const params = parsePaginationParams(event.url);
	const level = event.url.searchParams.get('level') || undefined;

	return jlptAdminLoad(async () => {
		const res = await listJlptAdminPackagesUseCase.exec({
			...params,
			level
		});
		return {
			items: res.items,
			meta: res.meta,
			filters: {
				level: level ?? '',
				search: params.search ?? ''
			}
		};
	});
}

export function loadJlptAdminPackageBuilder(id: string) {
	return jlptAdminLoad(async () => {
		if (id === 'new') {
			return {
				detail: null as JlptAdminPackageDetail | null,
				availableQuestions: []
			};
		}
		const detail = await getJlptAdminPackageUseCase.exec(id);
		const availableRes = await listJlptAdminQuestionsUseCase
			.exec({
				level: detail.level,
				usage: 'mock',
				unassigned_mock: true,
				page: 1,
				limit: 100
			})
			.catch(() => ({
				items: [],
				meta: { page: 1, limit: 100, total: 0, total_pages: 1 }
			}));
		return {
			detail,
			availableQuestions: availableRes.items
		};
	});
}
