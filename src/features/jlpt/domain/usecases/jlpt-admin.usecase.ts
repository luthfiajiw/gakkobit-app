import type { PaginatedResult } from '$lib/models/pagination.model';
import type {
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
	JlptLevelBlueprint,
	JlptMedia,
	JlptRenderAudioResult,
	JlptVoiceInfo
} from '../entities/jlpt.entity';
import type { JlptAdminRepository } from '../repositories/jlpt.repository';

export class ListJlptAdminBlueprintsUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(): Promise<JlptLevelBlueprint[]> {
		return this.repository.listBlueprints();
	}
}

export class ListJlptAdminVoicesUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(): Promise<JlptVoiceInfo[]> {
		return this.repository.listVoices();
	}
}

export class UploadJlptAdminMediaUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(file: File, kind?: 'image' | 'audio'): Promise<JlptMedia> {
		return this.repository.uploadMedia(file, kind);
	}
}

export class ListJlptAdminStimulusGroupsUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(query?: JlptAdminStimulusListQuery): Promise<PaginatedResult<JlptAdminStimulusGroup>> {
		return this.repository.listStimulusGroups(query);
	}
}

export class GetJlptAdminStimulusGroupUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string): Promise<JlptAdminStimulusGroup> {
		return this.repository.getStimulusGroup(id);
	}
}

export class CreateJlptAdminStimulusGroupUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(payload: JlptAdminStimulusGroupPayload): Promise<JlptAdminStimulusGroup> {
		return this.repository.createStimulusGroup(payload);
	}
}

export class UpdateJlptAdminStimulusGroupUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string, payload: JlptAdminStimulusGroupPayload): Promise<JlptAdminStimulusGroup> {
		return this.repository.updateStimulusGroup(id, payload);
	}
}

export class DeleteJlptAdminStimulusGroupUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string): Promise<void> {
		return this.repository.deleteStimulusGroup(id);
	}
}

export class RenderJlptAdminStimulusGroupAudioUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string): Promise<JlptRenderAudioResult> {
		return this.repository.renderStimulusGroupAudio(id);
	}
}

export class ListJlptAdminQuestionsUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(query?: JlptAdminQuestionListQuery): Promise<PaginatedResult<JlptAdminQuestionSummary>> {
		return this.repository.listQuestions(query);
	}
}

export class GetJlptAdminQuestionUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string): Promise<JlptAdminQuestionDetail> {
		return this.repository.getQuestion(id);
	}
}

export class CreateJlptAdminQuestionUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(payload: JlptAdminQuestionPayload): Promise<JlptAdminQuestionDetail> {
		return this.repository.createQuestion(payload);
	}
}

export class UpdateJlptAdminQuestionUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string, payload: JlptAdminQuestionPayload): Promise<JlptAdminQuestionDetail> {
		return this.repository.updateQuestion(id, payload);
	}
}

export class DeleteJlptAdminQuestionUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string): Promise<void> {
		return this.repository.deleteQuestion(id);
	}
}

export class RenderJlptAdminQuestionAudioUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string): Promise<JlptRenderAudioResult> {
		return this.repository.renderQuestionAudio(id);
	}
}

export class ListJlptAdminPackagesUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(query?: JlptAdminPackageListQuery): Promise<PaginatedResult<JlptAdminPackageSummary>> {
		return this.repository.listPackages(query);
	}
}

export class GetJlptAdminPackageUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string): Promise<JlptAdminPackageDetail> {
		return this.repository.getPackage(id);
	}
}

export class CreateJlptAdminPackageUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(payload: JlptAdminCreatePackagePayload): Promise<JlptAdminPackageDetail> {
		return this.repository.createPackage(payload);
	}
}

export class UpdateJlptAdminPackageUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string, payload: JlptAdminUpdatePackagePayload): Promise<JlptAdminPackageDetail> {
		return this.repository.updatePackage(id, payload);
	}
}

export class PublishJlptAdminPackageUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string, isPublished: boolean): Promise<JlptAdminPackageDetail> {
		return this.repository.publishPackage(id, isPublished);
	}
}

export class DeleteJlptAdminPackageUseCase {
	constructor(private readonly repository: JlptAdminRepository) {}
	exec(id: string): Promise<void> {
		return this.repository.deletePackage(id);
	}
}
