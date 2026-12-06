import type { PaginatedResult } from '$lib/models/pagination.model';
import type {
	AdminGrammarPointDetail,
	AdminGrammarPointListQuery,
	AdminGrammarPointSummary,
	AdminGrammarTopic,
	AdminGrammarTopicListQuery,
	GrammarPointDetail,
	GrammarPointListQuery,
	GrammarPointPayload,
	GrammarPointSummary,
	GrammarTopicDetail,
	GrammarTopicListQuery,
	GrammarTopicPayload,
	GrammarTopicSummary
} from '../entities/grammar.entity';

export interface GrammarRepository {
	listTopics(query?: GrammarTopicListQuery): Promise<GrammarTopicSummary[]>;
	getTopicDetail(id: string): Promise<GrammarTopicDetail>;
	listPoints(query?: GrammarPointListQuery): Promise<PaginatedResult<GrammarPointSummary>>;
	getPointDetail(id: string): Promise<GrammarPointDetail>;
}

export interface GrammarAdminRepository {
	listAdminTopics(query?: AdminGrammarTopicListQuery): Promise<PaginatedResult<AdminGrammarTopic>>;
	getAdminTopic(id: string): Promise<AdminGrammarTopic>;
	createAdminTopic(payload: GrammarTopicPayload): Promise<AdminGrammarTopic>;
	updateAdminTopic(id: string, payload: GrammarTopicPayload): Promise<AdminGrammarTopic>;
	deleteAdminTopic(id: string): Promise<void>;
	listAdminPoints(
		query?: AdminGrammarPointListQuery
	): Promise<PaginatedResult<AdminGrammarPointSummary>>;
	getAdminPoint(id: string): Promise<AdminGrammarPointDetail>;
	createAdminPoint(payload: GrammarPointPayload): Promise<AdminGrammarPointDetail>;
	updateAdminPoint(id: string, payload: GrammarPointPayload): Promise<AdminGrammarPointDetail>;
	deleteAdminPoint(id: string): Promise<void>;
}
