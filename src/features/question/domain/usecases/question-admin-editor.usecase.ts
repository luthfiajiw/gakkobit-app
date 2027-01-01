import type { QuestionAdminRepository } from '../repositories/question-admin.repository';
import { HttpError } from '$lib/http/http-error';
import type { QuestionKanaTemplateMetadata } from '../entities/question-kana-template.entity';
import type {
	QuestionAdminEditorData,
	QuestionCourseCatalogReader
} from '../entities/question-admin.entity';
export class GetQuestionAdminEditorUseCase {
	constructor(
		private readonly repository: QuestionAdminRepository,
		private readonly courseCatalog: QuestionCourseCatalogReader
	) {}
	async exec(
		id: string,
		parentId: string | null,
		{ snapshot = false }: { snapshot?: boolean } = {}
	): Promise<QuestionAdminEditorData> {
		const item =
			id === 'new' ? { data: null, draft: null } : await this.repository.getAdminContent(id);
		const readOnly = snapshot || Boolean(item.data?.is_historical || item.data?.archived_at);
		const source = readOnly ? item.data : (item.draft ?? item.data);
		const isExam = source?.kind === 'final_exam';
		const targetId = isExam
			? (source.module_id ?? item.data?.module_id)
			: (source?.lesson_id ?? item.data?.lesson_id ?? parentId);
		const templateIds = new Set<string>();
		if (source?.skill === 'writing' && Array.isArray(source.questions)) {
			for (const question of source.questions) {
				if (typeof question?.stroke_template_id === 'string' && question.stroke_template_id)
					templateIds.add(question.stroke_template_id);
			}
		}
		const [targetTitle, templates] = await Promise.all([
			!readOnly && typeof targetId === 'string' && targetId
				? this.courseCatalog.getTitle(isExam ? 'module' : 'lesson', targetId)
				: null,
			Promise.all(
				[...templateIds].map(async (templateId): Promise<QuestionKanaTemplateMetadata | null> => {
					try {
						return await this.repository.getAdminTemplate(templateId);
					} catch (error) {
						if (error instanceof HttpError && error.status === 404) return null;
						throw error;
					}
				})
			)
		]);
		return {
			kind: 'question_set',
			id,
			parentId,
			record: item.data,
			draft: item.draft,
			targetTitle,
			templates: templates.filter((template) => template !== null)
		};
	}
}
