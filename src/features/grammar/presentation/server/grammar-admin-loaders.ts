import { error, redirect, type ServerLoadEvent } from '@sveltejs/kit';
import { grammarAdminRepository } from '$dependencies/grammar.dependency';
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
			const [pointsResult, allTopicsResult] = await Promise.all([
				grammarAdminRepository.listAdminPoints({
					...params,
					level,
					topic_id: topicId,
					status
				}),
				grammarAdminRepository.listAdminTopics({ limit: 100, page: 1, status: 'all' })
			]);
			return {
				tab,
				topics: allTopicsResult.items,
				topicsMeta: allTopicsResult.meta,
				points: pointsResult.items,
				pointsMeta: pointsResult.meta
			};
		}

		const topicsResult = await grammarAdminRepository.listAdminTopics({
			...params,
			level,
			status
		});
		return {
			tab,
			topics: topicsResult.items,
			topicsMeta: topicsResult.meta,
			points: [],
			pointsMeta: undefined
		};
	});
}

export function loadGrammarAdminTopicEditor(id: string) {
	return grammarAdminLoad(async () => {
		if (id === 'new') {
			const list = await grammarAdminRepository.listAdminTopics({ limit: 100, page: 1, status: 'all' });
			const nextOrder = Math.max(0, ...list.items.map((item) => item.order_index)) + 1;
			return { topic: null, nextOrder };
		}
		const topic = await grammarAdminRepository.getAdminTopic(id);
		return { topic, nextOrder: topic.order_index };
	});
}

export function loadGrammarAdminPointEditor(id: string) {
	return grammarAdminLoad(async () => {
		const [topicsRes, allPointsRes] = await Promise.all([
			grammarAdminRepository.listAdminTopics({ limit: 100, page: 1, status: 'all' }),
			grammarAdminRepository.listAdminPoints({ limit: 100, page: 1, status: 'all' })
		]);

		if (id === 'new') {
			return {
				point: null,
				topics: topicsRes.items,
				allPoints: allPointsRes.items
			};
		}

		const point = await grammarAdminRepository.getAdminPoint(id);
		return {
			point,
			topics: topicsRes.items,
			allPoints: allPointsRes.items.filter((item) => item.id !== point.id)
		};
	});
}
