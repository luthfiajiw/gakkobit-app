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

export interface SrsRepository {
	getSummary(): Promise<SrsSummary>;
	getSession(): Promise<SrsSession>;
	getStats(): Promise<SrsStats>;
	submitReview(payload: SubmitSrsReviewPayload): Promise<SubmitSrsReviewResult>;
	enroll(payload: SrsEnrollPayload): Promise<SrsEnrollmentStatus>;
	getTopicStatus(topicId: string): Promise<SrsTopicEnrollmentStatus>;
	enrollTopic(topicId: string): Promise<SrsTopicEnrollmentStatus>;
	resetTopic(topicId: string): Promise<void>;
}
