import type { PaginatedResult } from '$lib/models/pagination.model';
import type {
	RecordSpeakingResultData,
	RecordSpeakingResultPayload,
	ShadowingItem,
	ShadowingListQuery,
	SpeakingAssessmentTokenData,
	SpeakingQuotaInfo
} from '../entities/speaking.entity';
import type { SpeakingRepository } from '../repositories/speaking.repository';

export class GetSpeakingQuotaUseCase {
	constructor(private readonly repository: SpeakingRepository) {}
	exec(): Promise<SpeakingQuotaInfo> {
		return this.repository.getQuota();
	}
}

export class IssueSpeakingAssessmentTokenUseCase {
	constructor(private readonly repository: SpeakingRepository) {}
	exec(): Promise<SpeakingAssessmentTokenData> {
		return this.repository.issueAssessmentToken();
	}
}

export class RecordSpeakingResultUseCase {
	constructor(private readonly repository: SpeakingRepository) {}
	exec(payload: RecordSpeakingResultPayload): Promise<RecordSpeakingResultData> {
		return this.repository.recordResult(payload);
	}
}

export class ListShadowingItemsUseCase {
	constructor(private readonly repository: SpeakingRepository) {}
	exec(query?: ShadowingListQuery): Promise<PaginatedResult<ShadowingItem>> {
		return this.repository.listShadowing(query);
	}
}
