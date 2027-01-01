import type { PaginationQueryOptions } from '$lib/models/pagination.model';
import type { QuestionKanaTemplateMetadata } from './question-kana-template.entity';
export type QuestionAdminRecord = {
	id: string;
	title: string;
	slug?: string;
	description?: string | null;
	thumbnail_url?: string | null;
	is_published?: boolean;
	archived_at?: string | null;
	order_index?: number;
	course_id?: string;
	module_id?: string | null;
	lesson_id?: string | null;
	kind?: string;
	skill?: string | null;
	version?: number;
	lineage_id?: string;
	has_draft?: boolean;
	has_attempts?: boolean;
	is_historical?: boolean;
	module_count?: number;
	lesson_count?: number;
};

export type QuestionAdminListQueryOptions = PaginationQueryOptions & {
	skill?: string;
	kind?: string;
	status?: string;
	lesson_id?: string;
	module_id?: string;
	lineage_id?: string;
};
export type QuestionAdminContentRecord = Record<string, unknown>;
export type QuestionAdminContentDetail = {
	data: QuestionAdminContentRecord;
	draft: QuestionAdminContentRecord | null;
};
export type QuestionAdminContentAction = 'save' | 'publish' | 'remove' | 'restore';
export type QuestionAdminMutationResult = { id?: string; archived?: boolean };
export interface QuestionCourseCatalogReader {
	getTitle(kind: 'lesson' | 'module', id: string): Promise<string | null>;
}
export type QuestionAdminEditorData = {
	kind: 'question_set';
	id: string;
	parentId: string | null;
	record: QuestionAdminContentRecord | null;
	draft: QuestionAdminContentRecord | null;
	targetTitle: string | null;
	templates: QuestionKanaTemplateMetadata[];
};
