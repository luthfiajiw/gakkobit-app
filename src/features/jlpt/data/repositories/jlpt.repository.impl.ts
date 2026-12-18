import type { PaginatedResult } from '$lib/models/pagination.model';
import type {
	JlptActiveSessionData,
	JlptAdminCreatePackagePayload,
	JlptAdminPackageDetail,
	JlptAdminPackageListQuery,
	JlptAdminPackageSummary,
	JlptAdminQuestionDetail,
	JlptAdminQuestionListQuery,
	JlptAdminQuestionPayload,
	JlptAdminQuestionSummary,
	JlptAdminStimulusGroup,
	JlptAdminStimulusGroupPayload,
	JlptAdminStimulusListQuery,
	JlptAdminUpdatePackagePayload,
	JlptAnswerInput,
	JlptAttemptDetailData,
	JlptAttemptState,
	JlptLevelBlueprint,
	JlptMedia,
	JlptRenderAudioResult,
	JlptSaveAnswersResult,
	JlptSessionSubmitResult,
	JlptStudentPackageDetail,
	JlptStudentPackageListQuery,
	JlptStudentPackageSummary,
	JlptVoiceInfo
} from '../../domain/entities/jlpt.entity';
import type {
	GrammarStarCheckResponse,
	MistakeListItem,
	MistakeListQuery,
	MistakeListResult,
	MistakeReviewAnswerPayload,
	MistakeReviewQuery,
	MistakeReviewSession,
	MistakeReviewSubmitResult,
	ReadingCheckAnswerInput,
	ReadingCheckResponse,
	WeaknessAnalysisData
} from '../../domain/entities/jlpt-mistake.entity';
import type {
	PlacementAbandonResult,
	PlacementAttemptDetail,
	PlacementDismissResult,
	PlacementStageAnswerInput,
	PlacementStageCode,
	PlacementStageSubmitResult,
	PlacementStatusData
} from '../../domain/entities/jlpt-placement.entity';
import type {
	JlptAdminRepository,
	JlptRepository
} from '../../domain/repositories/jlpt.repository';
import type { JlptSource } from '../sources/jlpt.source';

export class JlptRepositoryImpl implements JlptRepository, JlptAdminRepository {
	constructor(private readonly source: JlptSource) {}

	listBlueprints(): Promise<JlptLevelBlueprint[]> {
		return this.source.listBlueprints();
	}

	listMockPackages(
		query?: JlptStudentPackageListQuery
	): Promise<PaginatedResult<JlptStudentPackageSummary>> {
		return this.source.listMockPackages(query);
	}

	getMockPackage(id: string): Promise<JlptStudentPackageDetail> {
		return this.source.getMockPackage(id);
	}

	startOrResumeAttempt(packageId: string): Promise<JlptAttemptState> {
		return this.source.startOrResumeAttempt(packageId);
	}

	getAttemptDetail(attemptId: string): Promise<JlptAttemptDetailData> {
		return this.source.getAttemptDetail(attemptId);
	}

	startSession(attemptId: string, sessionAttemptId: string): Promise<JlptActiveSessionData> {
		return this.source.startSession(attemptId, sessionAttemptId);
	}

	saveSessionAnswers(
		attemptId: string,
		sessionAttemptId: string,
		answers: JlptAnswerInput[]
	): Promise<JlptSaveAnswersResult> {
		return this.source.saveSessionAnswers(attemptId, sessionAttemptId, answers);
	}

	submitSession(
		attemptId: string,
		sessionAttemptId: string,
		answers?: JlptAnswerInput[]
	): Promise<JlptSessionSubmitResult> {
		return this.source.submitSession(attemptId, sessionAttemptId, answers);
	}

	checkReadingAnswers(
		readingId: string,
		answers: ReadingCheckAnswerInput[],
		completionId?: string
	): Promise<ReadingCheckResponse> {
		return this.source.checkReadingAnswers(readingId, answers, completionId);
	}

	checkGrammarStar(
		grammarPointId: string,
		exampleId: string,
		placedTokens: string[]
	): Promise<GrammarStarCheckResponse> {
		return this.source.checkGrammarStar(grammarPointId, exampleId, placedTokens);
	}

	listMistakes(query?: MistakeListQuery): Promise<MistakeListResult> {
		return this.source.listMistakes(query);
	}

	archiveMistake(id: string): Promise<MistakeListItem> {
		return this.source.archiveMistake(id);
	}

	unarchiveMistake(id: string): Promise<MistakeListItem> {
		return this.source.unarchiveMistake(id);
	}

	getMistakeReviewSession(query?: MistakeReviewQuery): Promise<MistakeReviewSession> {
		return this.source.getMistakeReviewSession(query);
	}

	submitMistakeReviewAnswer(
		mistakeId: string,
		payload: MistakeReviewAnswerPayload
	): Promise<MistakeReviewSubmitResult> {
		return this.source.submitMistakeReviewAnswer(mistakeId, payload);
	}

	getWeaknessAnalysis(level?: string): Promise<WeaknessAnalysisData> {
		return this.source.getWeaknessAnalysis(level);
	}

	getPlacementStatus(): Promise<PlacementStatusData> {
		return this.source.getPlacementStatus();
	}

	dismissPlacementOnboarding(): Promise<PlacementDismissResult> {
		return this.source.dismissPlacementOnboarding();
	}

	startOrResumePlacementAttempt(): Promise<PlacementAttemptDetail> {
		return this.source.startOrResumePlacementAttempt();
	}

	getPlacementAttemptDetail(attemptId: string): Promise<PlacementAttemptDetail> {
		return this.source.getPlacementAttemptDetail(attemptId);
	}

	submitPlacementStage(
		attemptId: string,
		stageCode: PlacementStageCode,
		answers: PlacementStageAnswerInput[]
	): Promise<PlacementStageSubmitResult> {
		return this.source.submitPlacementStage(attemptId, stageCode, answers);
	}

	abandonPlacementAttempt(attemptId: string): Promise<PlacementAbandonResult> {
		return this.source.abandonPlacementAttempt(attemptId);
	}

	listVoices(): Promise<JlptVoiceInfo[]> {
		return this.source.listVoices();
	}

	uploadMedia(file: File, kind?: 'image' | 'audio'): Promise<JlptMedia> {
		return this.source.uploadMedia(file, kind);
	}

	listStimulusGroups(
		query?: JlptAdminStimulusListQuery
	): Promise<PaginatedResult<JlptAdminStimulusGroup>> {
		return this.source.listStimulusGroups(query);
	}

	getStimulusGroup(id: string): Promise<JlptAdminStimulusGroup> {
		return this.source.getStimulusGroup(id);
	}

	createStimulusGroup(payload: JlptAdminStimulusGroupPayload): Promise<JlptAdminStimulusGroup> {
		return this.source.createStimulusGroup(payload);
	}

	updateStimulusGroup(
		id: string,
		payload: JlptAdminStimulusGroupPayload
	): Promise<JlptAdminStimulusGroup> {
		return this.source.updateStimulusGroup(id, payload);
	}

	deleteStimulusGroup(id: string): Promise<void> {
		return this.source.deleteStimulusGroup(id);
	}

	renderStimulusGroupAudio(id: string): Promise<JlptRenderAudioResult> {
		return this.source.renderStimulusGroupAudio(id);
	}

	listQuestions(
		query?: JlptAdminQuestionListQuery
	): Promise<PaginatedResult<JlptAdminQuestionSummary>> {
		return this.source.listQuestions(query);
	}

	getQuestion(id: string): Promise<JlptAdminQuestionDetail> {
		return this.source.getQuestion(id);
	}

	createQuestion(payload: JlptAdminQuestionPayload): Promise<JlptAdminQuestionDetail> {
		return this.source.createQuestion(payload);
	}

	updateQuestion(id: string, payload: JlptAdminQuestionPayload): Promise<JlptAdminQuestionDetail> {
		return this.source.updateQuestion(id, payload);
	}

	deleteQuestion(id: string): Promise<void> {
		return this.source.deleteQuestion(id);
	}

	renderQuestionAudio(id: string): Promise<JlptRenderAudioResult> {
		return this.source.renderQuestionAudio(id);
	}

	listPackages(
		query?: JlptAdminPackageListQuery
	): Promise<PaginatedResult<JlptAdminPackageSummary>> {
		return this.source.listPackages(query);
	}

	getPackage(id: string): Promise<JlptAdminPackageDetail> {
		return this.source.getPackage(id);
	}

	createPackage(payload: JlptAdminCreatePackagePayload): Promise<JlptAdminPackageDetail> {
		return this.source.createPackage(payload);
	}

	updatePackage(
		id: string,
		payload: JlptAdminUpdatePackagePayload
	): Promise<JlptAdminPackageDetail> {
		return this.source.updatePackage(id, payload);
	}

	publishPackage(id: string, isPublished: boolean): Promise<JlptAdminPackageDetail> {
		return this.source.publishPackage(id, isPublished);
	}

	deletePackage(id: string): Promise<void> {
		return this.source.deletePackage(id);
	}
}
