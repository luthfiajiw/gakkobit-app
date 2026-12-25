import type { PaginatedResult } from '$lib/models/pagination.model';
import type {
	JlptActiveSessionData,
	JlptAnswerInput,
	JlptAttemptDetailData,
	JlptAttemptState,
	JlptLevelBlueprint,
	JlptSaveAnswersResult,
	JlptSessionSubmitResult,
	JlptStudentPackageDetail,
	JlptStudentPackageListQuery,
	JlptStudentPackageSummary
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
import type { JlptRepository } from '../repositories/jlpt.repository';

export class ListJlptBlueprintsUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(): Promise<JlptLevelBlueprint[]> {
		return this.repository.listBlueprints();
	}
}

export class ListJlptMockPackagesUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(query?: JlptStudentPackageListQuery): Promise<PaginatedResult<JlptStudentPackageSummary>> {
		return this.repository.listMockPackages(query);
	}
}

export class GetJlptMockPackageUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(id: string): Promise<JlptStudentPackageDetail> {
		return this.repository.getMockPackage(id);
	}
}

export class StartOrResumeJlptAttemptUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(packageId: string): Promise<JlptAttemptState> {
		return this.repository.startOrResumeAttempt(packageId);
	}
}

export class GetJlptAttemptDetailUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(attemptId: string): Promise<JlptAttemptDetailData> {
		return this.repository.getAttemptDetail(attemptId);
	}
}

export class StartJlptSessionUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(attemptId: string, sessionAttemptId: string): Promise<JlptActiveSessionData> {
		return this.repository.startSession(attemptId, sessionAttemptId);
	}
}

export class SaveJlptSessionAnswersUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(
		attemptId: string,
		sessionAttemptId: string,
		answers: JlptAnswerInput[]
	): Promise<JlptSaveAnswersResult> {
		return this.repository.saveSessionAnswers(attemptId, sessionAttemptId, answers);
	}
}

export class SubmitJlptSessionUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(
		attemptId: string,
		sessionAttemptId: string,
		answers?: JlptAnswerInput[]
	): Promise<JlptSessionSubmitResult> {
		return this.repository.submitSession(attemptId, sessionAttemptId, answers);
	}
}

export class CheckJlptReadingAnswersUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(
		readingId: string,
		answers: ReadingCheckAnswerInput[],
		completionId?: string
	): Promise<ReadingCheckResponse> {
		return this.repository.checkReadingAnswers(readingId, answers, completionId);
	}
}

export class CheckJlptGrammarStarUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(
		grammarPointId: string,
		exampleId: string,
		placedTokens: string[]
	): Promise<GrammarStarCheckResponse> {
		return this.repository.checkGrammarStar(grammarPointId, exampleId, placedTokens);
	}
}

export class ListJlptMistakesUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(query?: MistakeListQuery): Promise<MistakeListResult> {
		return this.repository.listMistakes(query);
	}
}

export class ArchiveJlptMistakeUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(id: string): Promise<MistakeListItem> {
		return this.repository.archiveMistake(id);
	}
}

export class UnarchiveJlptMistakeUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(id: string): Promise<MistakeListItem> {
		return this.repository.unarchiveMistake(id);
	}
}

export class GetJlptMistakeReviewSessionUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(query?: MistakeReviewQuery): Promise<MistakeReviewSession> {
		return this.repository.getMistakeReviewSession(query);
	}
}

export class SubmitJlptMistakeReviewAnswerUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(
		mistakeId: string,
		payload: MistakeReviewAnswerPayload
	): Promise<MistakeReviewSubmitResult> {
		return this.repository.submitMistakeReviewAnswer(mistakeId, payload);
	}
}

export class GetJlptWeaknessAnalysisUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(level?: string): Promise<WeaknessAnalysisData> {
		return this.repository.getWeaknessAnalysis(level);
	}
}

export class GetJlptPlacementStatusUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(): Promise<PlacementStatusData> {
		return this.repository.getPlacementStatus();
	}
}

export class DismissJlptPlacementOnboardingUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(): Promise<PlacementDismissResult> {
		return this.repository.dismissPlacementOnboarding();
	}
}

export class StartOrResumeJlptPlacementAttemptUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(): Promise<PlacementAttemptDetail> {
		return this.repository.startOrResumePlacementAttempt();
	}
}

export class GetJlptPlacementAttemptDetailUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(attemptId: string): Promise<PlacementAttemptDetail> {
		return this.repository.getPlacementAttemptDetail(attemptId);
	}
}

export class SubmitJlptPlacementStageUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(
		attemptId: string,
		stageCode: PlacementStageCode,
		answers: PlacementStageAnswerInput[]
	): Promise<PlacementStageSubmitResult> {
		return this.repository.submitPlacementStage(attemptId, stageCode, answers);
	}
}

export class AbandonJlptPlacementAttemptUseCase {
	constructor(private readonly repository: JlptRepository) {}
	exec(attemptId: string): Promise<PlacementAbandonResult> {
		return this.repository.abandonPlacementAttempt(attemptId);
	}
}
