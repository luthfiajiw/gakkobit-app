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
} from '../../domain/entities/listening.entity';
import type {
	ListeningAdminRepository,
	ListeningRepository
} from '../../domain/repositories/listening.repository';
import type { ListeningSource } from '../sources/listening.source';

export class ListeningRepositoryImpl implements ListeningRepository, ListeningAdminRepository {
	constructor(private readonly source: ListeningSource) {}

	listSets(query?: ListeningListQuery): Promise<PaginatedResult<StudentListeningSetSummary>> {
		return this.source.listSets(query);
	}

	getSetOverview(id: string): Promise<StudentListeningSetOverview> {
		return this.source.getSetOverview(id);
	}

	startAttempt(
		setId: string,
		payload: StartListeningAttemptPayload
	): Promise<ListeningAttemptStartData> {
		return this.source.startAttempt(setId, payload);
	}

	answerPracticeItem(
		attemptId: string,
		payload: AnswerListeningItemPayload
	): Promise<ListeningPracticeAnswerData> {
		return this.source.answerPracticeItem(attemptId, payload);
	}

	submitAttempt(
		attemptId: string,
		payload: SubmitListeningAttemptPayload
	): Promise<ListeningSubmitAttemptData> {
		return this.source.submitAttempt(attemptId, payload);
	}

	getAttemptDetail(attemptId: string): Promise<ListeningAttemptDetailData> {
		return this.source.getAttemptDetail(attemptId);
	}

	listVoices(): Promise<ListeningVoiceInfo[]> {
		return this.source.listVoices();
	}

	uploadMedia(file: File): Promise<ListeningMedia> {
		return this.source.uploadMedia(file);
	}

	listAdminSets(
		query?: AdminListeningListQuery
	): Promise<PaginatedResult<AdminListeningSetSummary>> {
		return this.source.listAdminSets(query);
	}

	getAdminSet(id: string): Promise<AdminListeningSetDetail> {
		return this.source.getAdminSet(id);
	}

	createAdminSet(payload: ListeningSetPayload): Promise<AdminListeningSetDetail> {
		return this.source.createAdminSet(payload);
	}

	updateAdminSet(id: string, payload: ListeningSetPayload): Promise<AdminListeningSetDetail> {
		return this.source.updateAdminSet(id, payload);
	}

	deleteAdminSet(id: string): Promise<void> {
		return this.source.deleteAdminSet(id);
	}

	renderAdminSetAudio(id: string): Promise<ListeningRenderAudioData> {
		return this.source.renderAdminSetAudio(id);
	}
}
