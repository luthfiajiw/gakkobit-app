import type {
	SrsSession,
	SrsStats,
	SrsSummary,
	SrsTopicEnrollmentStatus,
	SubmitSrsReviewPayload,
	SubmitSrsReviewResult
} from '../entities/srs.entity';

export interface SrsRepository {
	getSummary(): Promise<SrsSummary>;
	getSession(): Promise<SrsSession>;
	getStats(): Promise<SrsStats>;
	submitReview(payload: SubmitSrsReviewPayload): Promise<SubmitSrsReviewResult>;
	getTopicStatus(topicId: string): Promise<SrsTopicEnrollmentStatus>;
	enrollTopic(topicId: string): Promise<SrsTopicEnrollmentStatus>;
	resetTopic(topicId: string): Promise<void>;
}
