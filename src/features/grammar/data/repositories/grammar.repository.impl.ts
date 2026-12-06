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
} from '../../domain/entities/grammar.entity';
import type {
	GrammarAdminRepository,
	GrammarRepository
} from '../../domain/repositories/grammar.repository';
import { GrammarSource } from '../sources/grammar.source';

export class GrammarRepositoryImpl implements GrammarRepository, GrammarAdminRepository {
	constructor(private readonly source: GrammarSource) {}

	listTopics(query?: GrammarTopicListQuery): Promise<GrammarTopicSummary[]> {
		return this.source.listTopics(query);
	}

	getTopicDetail(id: string): Promise<GrammarTopicDetail> {
		return this.source.getTopicDetail(id);
	}

	listPoints(query?: GrammarPointListQuery): Promise<PaginatedResult<GrammarPointSummary>> {
		return this.source.listPoints(query);
	}

	getPointDetail(id: string): Promise<GrammarPointDetail> {
		return this.source.getPointDetail(id);
	}

	listAdminTopics(query?: AdminGrammarTopicListQuery): Promise<PaginatedResult<AdminGrammarTopic>> {
		return this.source.listAdminTopics(query);
	}

	getAdminTopic(id: string): Promise<AdminGrammarTopic> {
		return this.source.getAdminTopic(id);
	}

	createAdminTopic(payload: GrammarTopicPayload): Promise<AdminGrammarTopic> {
		return this.source.createAdminTopic(payload);
	}

	updateAdminTopic(id: string, payload: GrammarTopicPayload): Promise<AdminGrammarTopic> {
		return this.source.updateAdminTopic(id, payload);
	}

	deleteAdminTopic(id: string): Promise<void> {
		return this.source.deleteAdminTopic(id);
	}

	listAdminPoints(
		query?: AdminGrammarPointListQuery
	): Promise<PaginatedResult<AdminGrammarPointSummary>> {
		return this.source.listAdminPoints(query);
	}

	getAdminPoint(id: string): Promise<AdminGrammarPointDetail> {
		return this.source.getAdminPoint(id);
	}

	createAdminPoint(payload: GrammarPointPayload): Promise<AdminGrammarPointDetail> {
		return this.source.createAdminPoint(payload);
	}

	updateAdminPoint(id: string, payload: GrammarPointPayload): Promise<AdminGrammarPointDetail> {
		return this.source.updateAdminPoint(id, payload);
	}

	deleteAdminPoint(id: string): Promise<void> {
		return this.source.deleteAdminPoint(id);
	}
}
