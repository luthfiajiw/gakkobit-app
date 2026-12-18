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
} from '../entities/jlpt.entity';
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
} from '../entities/jlpt-mistake.entity';
import type {
	PlacementAbandonResult,
	PlacementAttemptDetail,
	PlacementDismissResult,
	PlacementStageAnswerInput,
	PlacementStageCode,
	PlacementStageSubmitResult,
	PlacementStatusData
} from '../entities/jlpt-placement.entity';

export interface JlptRepository {
	listBlueprints(): Promise<JlptLevelBlueprint[]>;
	listMockPackages(
		query?: JlptStudentPackageListQuery
	): Promise<PaginatedResult<JlptStudentPackageSummary>>;
	getMockPackage(id: string): Promise<JlptStudentPackageDetail>;
	startOrResumeAttempt(packageId: string): Promise<JlptAttemptState>;
	getAttemptDetail(attemptId: string): Promise<JlptAttemptDetailData>;
	startSession(attemptId: string, sessionAttemptId: string): Promise<JlptActiveSessionData>;
	saveSessionAnswers(
		attemptId: string,
		sessionAttemptId: string,
		answers: JlptAnswerInput[]
	): Promise<JlptSaveAnswersResult>;
	submitSession(
		attemptId: string,
		sessionAttemptId: string,
		answers?: JlptAnswerInput[]
	): Promise<JlptSessionSubmitResult>;

	checkReadingAnswers(
		readingId: string,
		answers: ReadingCheckAnswerInput[],
		completionId?: string
	): Promise<ReadingCheckResponse>;
	checkGrammarStar(
		grammarPointId: string,
		exampleId: string,
		placedTokens: string[]
	): Promise<GrammarStarCheckResponse>;
	listMistakes(query?: MistakeListQuery): Promise<MistakeListResult>;
	archiveMistake(id: string): Promise<MistakeListItem>;
	unarchiveMistake(id: string): Promise<MistakeListItem>;
	getMistakeReviewSession(query?: MistakeReviewQuery): Promise<MistakeReviewSession>;
	submitMistakeReviewAnswer(
		mistakeId: string,
		payload: MistakeReviewAnswerPayload
	): Promise<MistakeReviewSubmitResult>;
	getWeaknessAnalysis(level?: string): Promise<WeaknessAnalysisData>;

	getPlacementStatus(): Promise<PlacementStatusData>;
	dismissPlacementOnboarding(): Promise<PlacementDismissResult>;
	startOrResumePlacementAttempt(): Promise<PlacementAttemptDetail>;
	getPlacementAttemptDetail(attemptId: string): Promise<PlacementAttemptDetail>;
	submitPlacementStage(
		attemptId: string,
		stageCode: PlacementStageCode,
		answers: PlacementStageAnswerInput[]
	): Promise<PlacementStageSubmitResult>;
	abandonPlacementAttempt(attemptId: string): Promise<PlacementAbandonResult>;
}

export interface JlptAdminRepository {
	listBlueprints(): Promise<JlptLevelBlueprint[]>;
	listVoices(): Promise<JlptVoiceInfo[]>;
	uploadMedia(file: File, kind?: 'image' | 'audio'): Promise<JlptMedia>;

	listStimulusGroups(
		query?: JlptAdminStimulusListQuery
	): Promise<PaginatedResult<JlptAdminStimulusGroup>>;
	getStimulusGroup(id: string): Promise<JlptAdminStimulusGroup>;
	createStimulusGroup(payload: JlptAdminStimulusGroupPayload): Promise<JlptAdminStimulusGroup>;
	updateStimulusGroup(
		id: string,
		payload: JlptAdminStimulusGroupPayload
	): Promise<JlptAdminStimulusGroup>;
	deleteStimulusGroup(id: string): Promise<void>;
	renderStimulusGroupAudio(id: string): Promise<JlptRenderAudioResult>;

	listQuestions(
		query?: JlptAdminQuestionListQuery
	): Promise<PaginatedResult<JlptAdminQuestionSummary>>;
	getQuestion(id: string): Promise<JlptAdminQuestionDetail>;
	createQuestion(payload: JlptAdminQuestionPayload): Promise<JlptAdminQuestionDetail>;
	updateQuestion(id: string, payload: JlptAdminQuestionPayload): Promise<JlptAdminQuestionDetail>;
	deleteQuestion(id: string): Promise<void>;
	renderQuestionAudio(id: string): Promise<JlptRenderAudioResult>;

	listPackages(
		query?: JlptAdminPackageListQuery
	): Promise<PaginatedResult<JlptAdminPackageSummary>>;
	getPackage(id: string): Promise<JlptAdminPackageDetail>;
	createPackage(payload: JlptAdminCreatePackagePayload): Promise<JlptAdminPackageDetail>;
	updatePackage(
		id: string,
		payload: JlptAdminUpdatePackagePayload
	): Promise<JlptAdminPackageDetail>;
	publishPackage(id: string, isPublished: boolean): Promise<JlptAdminPackageDetail>;
	deletePackage(id: string): Promise<void>;
}
