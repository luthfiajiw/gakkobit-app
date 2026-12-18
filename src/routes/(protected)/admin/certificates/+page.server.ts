import { defaultPaginationMeta, parsePaginationParams } from '$lib/models/pagination.model';
import { certificateAdminRepository } from '$features/certificate/data/repositories/certificate-admin.repository.impl';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, parent }) => {
	await parent();
	const options = parsePaginationParams(url);
	const params = new URLSearchParams({ page: String(options.page), limit: String(options.limit), search: options.search });
	const [documents, corrections] = await Promise.all([
		certificateAdminRepository.list(params).catch(() => null),
		certificateAdminRepository.corrections(new URLSearchParams({ limit: '100' })).catch(() => null)
	]);
	return { documents: documents && { items: documents.items, meta: defaultPaginationMeta(documents.total, options.limit, options.page) }, corrections };
};
