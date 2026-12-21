import { HttpError } from '$lib/http/http-error';
import {
	isCourseAdminContentKind,
	type CourseAdminContentAction,
	type CourseAdminContentRecord,
	type CourseAdminMutationResult
} from '$features/course/domain/entities/course-admin.entity';
import type { CourseAdminRepository } from '../repositories/course-admin.repository';
export class ManageCourseAdminContentUseCase {
	constructor(private readonly repository: CourseAdminRepository) {}
	async exec(
		action: CourseAdminContentAction,
		kind: string,
		id: string,
		payload?: CourseAdminContentRecord
	): Promise<CourseAdminMutationResult> {
		if (!isCourseAdminContentKind(kind)) throw new HttpError(400, 'Jenis konten tidak valid.');
		if (action === 'save') {
			if (payload === undefined) throw new HttpError(400, 'Form tidak lengkap.');
			if (kind === 'module' && id === 'new' && payload.order_index === null) {
				if (typeof payload.course_id !== 'string' || !payload.course_id)
					throw new HttpError(400, 'Pilih kursus untuk module.');
				const { modules } = await this.repository.getAdminCatalog(payload.course_id);
				payload = {
					...payload,
					order_index: modules.reduce(
						(next, module) => Math.max(next, (module.order_index ?? -1) + 1),
						0
					)
				};
			}
			if (kind === 'lesson' && id === 'new' && payload.order_index === null) {
				if (typeof payload.module_id !== 'string' || !payload.module_id) {
					throw new HttpError(400, 'Pilih module untuk lesson.');
				}
				const moduleId = payload.module_id;
				const { data: module } = await this.repository.getAdminContent('module', moduleId);
				if (typeof module.course_id !== 'string' || !module.course_id) {
					throw new HttpError(400, 'Module tidak memiliki kursus.');
				}
				const { lessons } = await this.repository.getAdminCatalog(module.course_id);
				payload = {
					...payload,
					order_index: lessons.filter((lesson) => lesson.module_id === moduleId).length
				};
			}
			return this.repository.saveAdminContent(kind, id === 'new' ? null : id, payload);
		}
		if (id === 'new')
			throw new HttpError(
				400,
				action === 'publish' ? 'Simpan draft terlebih dahulu.' : 'Konten tidak valid.'
			);
		if (action === 'publish') return this.repository.publishAdminContent(kind, id);
		if (action === 'remove') await this.repository.removeAdminContent(kind, id);
		else await this.repository.restoreAdminContent(kind, id);
		return {};
	}
}
