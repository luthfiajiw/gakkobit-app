import { HttpError } from '$lib/http/http-error';
import {
	isCourseAdminContentKind,
	type CourseAdminContentKind,
	type CourseAdminEditorData
} from '$features/course/domain/entities/course-admin.entity';
import type { CourseAdminRepository } from '../repositories/course-admin.repository';

export async function readCourseAdminTitle(
	repository: Pick<CourseAdminRepository, 'getAdminContent'>,
	kind: CourseAdminContentKind,
	id: string | null
): Promise<string | null> {
	if (!id) return null;
	try {
		const { data } = await repository.getAdminContent(kind, id);
		return typeof data.title === 'string' ? data.title : null;
	} catch (error) {
		if (error instanceof HttpError && (error.status === 400 || error.status === 404)) return null;
		throw error;
	}
}

export class GetCourseAdminEditorUseCase {
	constructor(private readonly repository: CourseAdminRepository) {}
	async exec(kind: string, id: string, parentId: string | null): Promise<CourseAdminEditorData> {
		if (!isCourseAdminContentKind(kind)) throw new HttpError(400, 'Jenis konten tidak valid.');
		const item =
			id === 'new' ? { data: null, draft: null } : await this.repository.getAdminContent(kind, id);
		const editor = { kind, id, parentId, record: item.data, draft: item.draft };
		if (kind === 'course') {
			const levelId = item.draft?.level_id ?? item.data?.level_id;
			if (typeof levelId !== 'string' || !levelId) return editor;
			try {
				const level = await this.repository.getAdminLevel(levelId);
				return { ...editor, levelName: level.name };
			} catch (error) {
				if (error instanceof HttpError && (error.status === 400 || error.status === 404))
					return editor;
				throw error;
			}
		}

		const parentField = kind === 'lesson' ? 'module_id' : 'course_id';
		const prerequisiteField = `${kind}_prerequisites`;
		const selectedParent = item.draft?.[parentField] ?? item.data?.[parentField] ?? parentId;
		const prerequisites = item.draft?.[prerequisiteField] ?? item.data?.[prerequisiteField];
		const prerequisiteId = Array.isArray(prerequisites) ? prerequisites[0] : null;
		const [parentTitle, prerequisiteTitle] = await Promise.all([
			readCourseAdminTitle(
				this.repository,
				kind === 'lesson' ? 'module' : 'course',
				typeof selectedParent === 'string' ? selectedParent : null
			),
			readCourseAdminTitle(
				this.repository,
				kind,
				typeof prerequisiteId === 'string' && prerequisiteId !== id ? prerequisiteId : null
			)
		]);
		return { ...editor, parentTitle, prerequisiteTitle };
	}
}
