import type { PaginatedResult } from '$lib/models/pagination.model';
import type {
	RecordSpeakingResultData,
	RecordSpeakingResultPayload,
	ShadowingItem,
	ShadowingListQuery,
	SpeakingAssessmentTokenData,
	SpeakingQuotaInfo
} from '../entities/speaking.entity';

export interface SpeakingRepository {
	getQuota(): Promise<SpeakingQuotaInfo>;
	issueAssessmentToken(): Promise<SpeakingAssessmentTokenData>;
	recordResult(payload: RecordSpeakingResultPayload): Promise<RecordSpeakingResultData>;
	listShadowing(query?: ShadowingListQuery): Promise<PaginatedResult<ShadowingItem>>;
}
