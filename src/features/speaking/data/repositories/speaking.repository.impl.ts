import type { PaginatedResult } from '$lib/models/pagination.model';
import type {
	RecordSpeakingResultData,
	RecordSpeakingResultPayload,
	ShadowingItem,
	ShadowingListQuery,
	SpeakingAssessmentTokenData,
	SpeakingQuotaInfo
} from '../../domain/entities/speaking.entity';
import type { SpeakingRepository } from '../../domain/repositories/speaking.repository';
import type { SpeakingSource } from '../sources/speaking.source';

export class SpeakingRepositoryImpl implements SpeakingRepository {
	constructor(private readonly source: SpeakingSource) {}

	getQuota(): Promise<SpeakingQuotaInfo> {
		return this.source.getQuota();
	}

	issueAssessmentToken(): Promise<SpeakingAssessmentTokenData> {
		return this.source.issueAssessmentToken();
	}

	recordResult(payload: RecordSpeakingResultPayload): Promise<RecordSpeakingResultData> {
		return this.source.recordResult(payload);
	}

	listShadowing(query?: ShadowingListQuery): Promise<PaginatedResult<ShadowingItem>> {
		return this.source.listShadowing(query);
	}
}
