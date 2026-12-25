import type { PaginatedResult } from '$lib/models/pagination.model';
import type {
	AdminListeningListQuery,
	AdminListeningSetDetail,
	AdminListeningSetSummary,
	AnswerListeningItemPayload,
	ListeningAttemptDetailData,
	ListeningAttemptStartData,
	ListeningListQuery,
	ListeningMedia,
	ListeningPracticeAnswerData,
	ListeningRenderAudioData,
	ListeningSetPayload,
	ListeningSubmitAttemptData,
	ListeningVoiceInfo,
	StartListeningAttemptPayload,
	StudentListeningSetOverview,
	StudentListeningSetSummary,
	SubmitListeningAttemptPayload
} from '../entities/listening.entity';
import type {
	ListeningAdminRepository,
	ListeningRepository
} from '../repositories/listening.repository';

export class ListListeningSetsUseCase {
	constructor(private readonly repository: ListeningRepository) {}
	exec(query?: ListeningListQuery): Promise<PaginatedResult<StudentListeningSetSummary>> {
		return this.repository.listSets(query);
	}
}

export class GetListeningSetOverviewUseCase {
	constructor(private readonly repository: ListeningRepository) {}
	exec(id: string): Promise<StudentListeningSetOverview> {
		return this.repository.getSetOverview(id);
	}
}

export class StartListeningAttemptUseCase {
	constructor(private readonly repository: ListeningRepository) {}
	exec(
		setId: string,
		payload: StartListeningAttemptPayload
	): Promise<ListeningAttemptStartData> {
		return this.repository.startAttempt(setId, payload);
	}
}

export class AnswerListeningPracticeItemUseCase {
	constructor(private readonly repository: ListeningRepository) {}
	exec(
		attemptId: string,
		payload: AnswerListeningItemPayload
	): Promise<ListeningPracticeAnswerData> {
		return this.repository.answerPracticeItem(attemptId, payload);
	}
}

export class SubmitListeningAttemptUseCase {
	constructor(private readonly repository: ListeningRepository) {}
	exec(
		attemptId: string,
		payload: SubmitListeningAttemptPayload
	): Promise<ListeningSubmitAttemptData> {
		return this.repository.submitAttempt(attemptId, payload);
	}
}

export class GetListeningAttemptDetailUseCase {
	constructor(private readonly repository: ListeningRepository) {}
	exec(attemptId: string): Promise<ListeningAttemptDetailData> {
		return this.repository.getAttemptDetail(attemptId);
	}
}

export class ListListeningAdminVoicesUseCase {
	constructor(private readonly repository: ListeningAdminRepository) {}
	exec(): Promise<ListeningVoiceInfo[]> {
		return this.repository.listVoices();
	}
}

export class UploadListeningAdminMediaUseCase {
	constructor(private readonly repository: ListeningAdminRepository) {}
	exec(file: File): Promise<ListeningMedia> {
		return this.repository.uploadMedia(file);
	}
}

export class ListListeningAdminSetsUseCase {
	constructor(private readonly repository: ListeningAdminRepository) {}
	exec(query?: AdminListeningListQuery): Promise<PaginatedResult<AdminListeningSetSummary>> {
		return this.repository.listAdminSets(query);
	}
}

export class GetListeningAdminSetUseCase {
	constructor(private readonly repository: ListeningAdminRepository) {}
	exec(id: string): Promise<AdminListeningSetDetail> {
		return this.repository.getAdminSet(id);
	}
}

export class CreateListeningAdminSetUseCase {
	constructor(private readonly repository: ListeningAdminRepository) {}
	exec(payload: ListeningSetPayload): Promise<AdminListeningSetDetail> {
		return this.repository.createAdminSet(payload);
	}
}

export class UpdateListeningAdminSetUseCase {
	constructor(private readonly repository: ListeningAdminRepository) {}
	exec(id: string, payload: ListeningSetPayload): Promise<AdminListeningSetDetail> {
		return this.repository.updateAdminSet(id, payload);
	}
}

export class DeleteListeningAdminSetUseCase {
	constructor(private readonly repository: ListeningAdminRepository) {}
	exec(id: string): Promise<void> {
		return this.repository.deleteAdminSet(id);
	}
}

export class RenderListeningAdminSetAudioUseCase {
	constructor(private readonly repository: ListeningAdminRepository) {}
	exec(id: string): Promise<ListeningRenderAudioData> {
		return this.repository.renderAdminSetAudio(id);
	}
}
