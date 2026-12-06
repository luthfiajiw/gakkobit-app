import type {
	SrsEnrollPayload,
	SrsEnrollmentStatus,
	SrsSession,
	SrsStats,
	SrsSummary,
	SrsTopicEnrollmentStatus,
	SubmitSrsReviewPayload,
	SubmitSrsReviewResult
} from '../../domain/entities/srs.entity';
import type { SrsRepository } from '../../domain/repositories/srs.repository';
import { SrsSource } from '../sources/srs.source';

export class SrsRepositoryImpl implements SrsRepository {
	constructor(private readonly source: SrsSource) {}

	getSummary(): Promise<SrsSummary> {
		return this.source.getSummary();
	}

	getSession(): Promise<SrsSession> {
		return this.source.getSession();
	}

	getStats(): Promise<SrsStats> {
		return this.source.getStats();
	}

	submitReview(payload: SubmitSrsReviewPayload): Promise<SubmitSrsReviewResult> {
		return this.source.submitReview(payload);
	}

	enroll(payload: SrsEnrollPayload): Promise<SrsEnrollmentStatus> {
		return this.source.enroll(payload);
	}

	getTopicStatus(topicId: string): Promise<SrsTopicEnrollmentStatus> {
		return this.source.getTopicStatus(topicId);
	}

	enrollTopic(topicId: string): Promise<SrsTopicEnrollmentStatus> {
		return this.source.enrollTopic(topicId);
	}

	resetTopic(topicId: string): Promise<void> {
		return this.source.resetTopic(topicId);
	}
}
