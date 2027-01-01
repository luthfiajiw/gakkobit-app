import type { QuestionKanaTemplateMetadata } from '../../domain/entities/question-kana-template.entity';
import type { PaginationMeta } from '$lib/models/pagination.model';

export type QuestionKanaTemplatesData = {
	templates: QuestionKanaTemplateMetadata[];
	meta?: PaginationMeta;
};
