import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type {
	JlptAdminPackageSession,
	JlptAdminQuestionPayload,
	JlptMondaiType,
	JlptQuestionLevel,
	JlptQuestionUsage,
	JlptSection
} from '$features/jlpt/domain/entities/jlpt.entity';
import { JlptSource } from '$features/jlpt/data/sources/jlpt.source';
import { JlptRepositoryImpl } from '$features/jlpt/data/repositories/jlpt.repository.impl';
import {
	AbandonJlptPlacementAttemptUseCase,
	ArchiveJlptMistakeUseCase,
	CheckJlptGrammarStarUseCase,
	CheckJlptReadingAnswersUseCase,
	DismissJlptPlacementOnboardingUseCase,
	GetJlptAttemptDetailUseCase,
	GetJlptMistakeReviewSessionUseCase,
	GetJlptMockPackageUseCase,
	GetJlptPlacementAttemptDetailUseCase,
	GetJlptPlacementStatusUseCase,
	GetJlptWeaknessAnalysisUseCase,
	ListJlptBlueprintsUseCase,
	ListJlptMistakesUseCase,
	ListJlptMockPackagesUseCase,
	SaveJlptSessionAnswersUseCase,
	StartJlptSessionUseCase,
	StartOrResumeJlptAttemptUseCase,
	StartOrResumeJlptPlacementAttemptUseCase,
	SubmitJlptMistakeReviewAnswerUseCase,
	SubmitJlptPlacementStageUseCase,
	SubmitJlptSessionUseCase,
	UnarchiveJlptMistakeUseCase
} from '$features/jlpt/domain/usecases/jlpt.usecase';
import {
	CreateJlptAdminPackageUseCase,
	CreateJlptAdminQuestionUseCase,
	CreateJlptAdminStimulusGroupUseCase,
	DeleteJlptAdminPackageUseCase,
	DeleteJlptAdminQuestionUseCase,
	DeleteJlptAdminStimulusGroupUseCase,
	GetJlptAdminPackageUseCase,
	GetJlptAdminQuestionUseCase,
	GetJlptAdminStimulusGroupUseCase,
	ListJlptAdminBlueprintsUseCase,
	ListJlptAdminPackagesUseCase,
	ListJlptAdminQuestionsUseCase,
	ListJlptAdminStimulusGroupsUseCase,
	ListJlptAdminVoicesUseCase,
	PublishJlptAdminPackageUseCase,
	RenderJlptAdminQuestionAudioUseCase,
	RenderJlptAdminStimulusGroupAudioUseCase,
	UpdateJlptAdminPackageUseCase,
	UpdateJlptAdminQuestionUseCase,
	UpdateJlptAdminStimulusGroupUseCase,
	UploadJlptAdminMediaUseCase
} from '$features/jlpt/domain/usecases/jlpt-admin.usecase';

const repository = new JlptRepositoryImpl(new JlptSource(requestFetch));

export const listJlptBlueprintsUseCase = new ListJlptBlueprintsUseCase(repository);
export const listJlptMockPackagesUseCase = new ListJlptMockPackagesUseCase(repository);
export const getJlptMockPackageUseCase = new GetJlptMockPackageUseCase(repository);
export const startOrResumeJlptAttemptUseCase = new StartOrResumeJlptAttemptUseCase(repository);
export const getJlptAttemptDetailUseCase = new GetJlptAttemptDetailUseCase(repository);
export const startJlptSessionUseCase = new StartJlptSessionUseCase(repository);
export const saveJlptSessionAnswersUseCase = new SaveJlptSessionAnswersUseCase(repository);
export const submitJlptSessionUseCase = new SubmitJlptSessionUseCase(repository);
export const checkJlptReadingAnswersUseCase = new CheckJlptReadingAnswersUseCase(repository);
export const checkJlptGrammarStarUseCase = new CheckJlptGrammarStarUseCase(repository);
export const listJlptMistakesUseCase = new ListJlptMistakesUseCase(repository);
export const archiveJlptMistakeUseCase = new ArchiveJlptMistakeUseCase(repository);
export const unarchiveJlptMistakeUseCase = new UnarchiveJlptMistakeUseCase(repository);
export const getJlptMistakeReviewSessionUseCase = new GetJlptMistakeReviewSessionUseCase(
	repository
);
export const submitJlptMistakeReviewAnswerUseCase = new SubmitJlptMistakeReviewAnswerUseCase(
	repository
);
export const getJlptWeaknessAnalysisUseCase = new GetJlptWeaknessAnalysisUseCase(repository);
export const getJlptPlacementStatusUseCase = new GetJlptPlacementStatusUseCase(repository);
export const dismissJlptPlacementOnboardingUseCase = new DismissJlptPlacementOnboardingUseCase(
	repository
);
export const startOrResumeJlptPlacementAttemptUseCase =
	new StartOrResumeJlptPlacementAttemptUseCase(repository);
export const getJlptPlacementAttemptDetailUseCase = new GetJlptPlacementAttemptDetailUseCase(
	repository
);
export const submitJlptPlacementStageUseCase = new SubmitJlptPlacementStageUseCase(repository);
export const abandonJlptPlacementAttemptUseCase = new AbandonJlptPlacementAttemptUseCase(
	repository
);

export const listJlptAdminBlueprintsUseCase = new ListJlptAdminBlueprintsUseCase(repository);
export const listJlptAdminVoicesUseCase = new ListJlptAdminVoicesUseCase(repository);
export const uploadJlptAdminMediaUseCase = new UploadJlptAdminMediaUseCase(repository);
export const listJlptAdminStimulusGroupsUseCase = new ListJlptAdminStimulusGroupsUseCase(
	repository
);
export const getJlptAdminStimulusGroupUseCase = new GetJlptAdminStimulusGroupUseCase(repository);
export const createJlptAdminStimulusGroupUseCase = new CreateJlptAdminStimulusGroupUseCase(
	repository
);
export const updateJlptAdminStimulusGroupUseCase = new UpdateJlptAdminStimulusGroupUseCase(
	repository
);
export const deleteJlptAdminStimulusGroupUseCase = new DeleteJlptAdminStimulusGroupUseCase(
	repository
);
export const renderJlptAdminStimulusGroupAudioUseCase =
	new RenderJlptAdminStimulusGroupAudioUseCase(repository);
export const listJlptAdminQuestionsUseCase = new ListJlptAdminQuestionsUseCase(repository);
export const getJlptAdminQuestionUseCase = new GetJlptAdminQuestionUseCase(repository);
export const createJlptAdminQuestionUseCase = new CreateJlptAdminQuestionUseCase(repository);
export const updateJlptAdminQuestionUseCase = new UpdateJlptAdminQuestionUseCase(repository);
export const deleteJlptAdminQuestionUseCase = new DeleteJlptAdminQuestionUseCase(repository);
export const renderJlptAdminQuestionAudioUseCase = new RenderJlptAdminQuestionAudioUseCase(
	repository
);
export const listJlptAdminPackagesUseCase = new ListJlptAdminPackagesUseCase(repository);
export const getJlptAdminPackageUseCase = new GetJlptAdminPackageUseCase(repository);
export const createJlptAdminPackageUseCase = new CreateJlptAdminPackageUseCase(repository);
export const updateJlptAdminPackageUseCase = new UpdateJlptAdminPackageUseCase(repository);
export const publishJlptAdminPackageUseCase = new PublishJlptAdminPackageUseCase(repository);
export const deleteJlptAdminPackageUseCase = new DeleteJlptAdminPackageUseCase(repository);

export interface JlptGenerationRequest {
	level: JlptQuestionLevel;
	section: JlptSection;
	mondai_type: JlptMondaiType;
	usage: JlptQuestionUsage;
	topic: string;
	source: string;
	count: number;
	difficulty: string;
	stimulus_group_id?: string;
	exclude?: string[];
}

export interface JlptGenerationDraft {
	question: Omit<JlptAdminQuestionPayload, 'audio_pause_sec'>;
	difficulty: 'easy' | 'medium' | 'hard';
	difficulty_rationale: string;
}

export const generateJlpt = (input: JlptGenerationRequest, signal: AbortSignal) =>
	requestGeneration<{ questions: JlptGenerationDraft[] }>(
		requestFetch,
		'/api/v1/admin/jlpt/questions/ai/generate',
		input,
		signal
	);

export interface JlptPackageSuggestion {
	sessions: JlptAdminPackageSession[];
	shortages: {
		session_code: JlptAdminPackageSession['session_code'];
		section: JlptSection;
		mondai_type: JlptMondaiType;
		missing: number;
	}[];
}

export async function suggestJlptPackage(
	id: string,
	perMondai: number,
	sessions: JlptAdminPackageSession[],
	signal: AbortSignal
) {
	const response = await requestFetch(`/api/v1/admin/jlpt/packages/${id}/suggest-questions`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			per_mondai: perMondai,
			sessions: sessions.map((session) => ({
				session_code: session.session_code,
				questions: session.questions.map(({ question_id, order_index, points_weight }) => ({
					question_id,
					order_index,
					points_weight
				}))
			}))
		}),
		signal
	});
	const payload = await response.json();
	if (!response.ok || !payload.success)
		throw new Error(payload.error || 'Gagal menyusun saran paket.');
	return payload.data as JlptPackageSuggestion;
}
