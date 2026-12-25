import { error, redirect, type ServerLoadEvent } from '@sveltejs/kit';
import {
	getGrammarAdminPointUseCase,
	getGrammarAdminTopicUseCase,
	listGrammarAdminPointsUseCase,
	listGrammarAdminTopicsUseCase
} from '$dependencies/grammar.dependency';
import { HttpError } from '$lib/http/http-error';
import { parsePaginationParams } from '$lib/models/pagination.model';

async function grammarAdminLoad<T>(work: () => Promise<T>): Promise<T> {
	try {
		return await work();
	} catch (cause) {
		if (cause instanceof HttpError) {
			if (cause.status === 401) redirect(303, '/signin');
			if (cause.status === 403) error(403, cause.message);
			if (cause.status === 404) error(404, cause.message);
			error(cause.status, cause.message);
		}
		error(500, 'Gagal memuat data admin tata bahasa.');
	}
}

export function loadGrammarAdminIndex(event: ServerLoadEvent) {
	event.depends('grammar:admin-list');
	const tab: 'topics' | 'points' =
		event.url.searchParams.get('tab') === 'points' ? 'points' : 'topics';
	const params = parsePaginationParams(event.url);
	const level = event.url.searchParams.get('level') || undefined;
	const status = event.url.searchParams.get('status') || 'all';
	const topicId = event.url.searchParams.get('topic_id') || undefined;

	return grammarAdminLoad(async () => {
		if (tab === 'points') {
			const [pointsResult, selectedTopic] = await Promise.all([
				listGrammarAdminPointsUseCase.exec({
					...params,
					level,
					topic_id: topicId,
					status
				}),
				topicId
					? getGrammarAdminTopicUseCase.exec(topicId).catch((cause) => {
							if (cause instanceof HttpError && (cause.status === 400 || cause.status === 404))
								return null;
							throw cause;
						})
					: null
			]);
			return {
				tab,
				topics: [],
				topicsMeta: undefined,
				selectedTopic,
				points: pointsResult.items,
				pointsMeta: pointsResult.meta
			};
		}

		const topicsResult = await listGrammarAdminTopicsUseCase.exec({
			...params,
			level,
			status
		});
		return {
			tab,
			topics: topicsResult.items,
			topicsMeta: topicsResult.meta,
			selectedTopic: null,
			points: [],
			pointsMeta: undefined
		};
	});
}

export function loadGrammarAdminTopicEditor(id: string) {
	return grammarAdminLoad(async () => {
		if (id === 'new') {
			const list = await listGrammarAdminTopicsUseCase.exec({
				limit: 100,
				page: 1,
				status: 'all'
			});
			const nextOrder = Math.max(0, ...list.items.map((item) => item.order_index)) + 1;
			return { topic: null, nextOrder };
		}
		const topic = await getGrammarAdminTopicUseCase.exec(id);
		return { topic, nextOrder: topic.order_index };
	});
}

export function loadGrammarAdminPointEditor(id: string) {
	return grammarAdminLoad(async () => {
		return { point: id === 'new' ? null : await getGrammarAdminPointUseCase.exec(id) };
	});
}
