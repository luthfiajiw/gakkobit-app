import type {
	SrsEnrollPayload,
	SrsEnrollmentStatus,
	SrsSession,
	SrsStats,
	SrsSummary,
	SrsTopicEnrollmentStatus,
	SubmitSrsReviewPayload,
	SubmitSrsReviewResult
} from '../entities/srs.entity';
import type { SrsRepository } from '../repositories/srs.repository';

export class GetSrsSummaryUseCase {
	constructor(private readonly repository: SrsRepository) {}
	exec(): Promise<SrsSummary> {
		return this.repository.getSummary();
	}
}

export class GetSrsSessionUseCase {
	constructor(private readonly repository: SrsRepository) {}
	exec(): Promise<SrsSession> {
		return this.repository.getSession();
	}
}

export class GetSrsStatsUseCase {
	constructor(private readonly repository: SrsRepository) {}
	exec(): Promise<SrsStats> {
		return this.repository.getStats();
	}
}

export class SubmitSrsReviewUseCase {
	constructor(private readonly repository: SrsRepository) {}
	exec(payload: SubmitSrsReviewPayload): Promise<SubmitSrsReviewResult> {
		return this.repository.submitReview(payload);
	}
}

export class EnrollSrsUseCase {
	constructor(private readonly repository: SrsRepository) {}
	exec(payload: SrsEnrollPayload): Promise<SrsEnrollmentStatus> {
		return this.repository.enroll(payload);
	}
}

export class GetSrsTopicStatusUseCase {
	constructor(private readonly repository: SrsRepository) {}
	exec(topicId: string): Promise<SrsTopicEnrollmentStatus> {
		return this.repository.getTopicStatus(topicId);
	}
}

export class EnrollSrsTopicUseCase {
	constructor(private readonly repository: SrsRepository) {}
	exec(topicId: string): Promise<SrsTopicEnrollmentStatus> {
		return this.repository.enrollTopic(topicId);
	}
}

export class ResetSrsTopicUseCase {
	constructor(private readonly repository: SrsRepository) {}
	exec(topicId: string): Promise<void> {
		return this.repository.resetTopic(topicId);
	}
}
