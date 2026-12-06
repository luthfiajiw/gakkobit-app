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

export interface ListeningRepository {
	listSets(query?: ListeningListQuery): Promise<PaginatedResult<StudentListeningSetSummary>>;
	getSetOverview(id: string): Promise<StudentListeningSetOverview>;
	startAttempt(
		setId: string,
		payload: StartListeningAttemptPayload
	): Promise<ListeningAttemptStartData>;
	answerPracticeItem(
		attemptId: string,
		payload: AnswerListeningItemPayload
	): Promise<ListeningPracticeAnswerData>;
	submitAttempt(
		attemptId: string,
		payload: SubmitListeningAttemptPayload
	): Promise<ListeningSubmitAttemptData>;
	getAttemptDetail(attemptId: string): Promise<ListeningAttemptDetailData>;
}

export interface ListeningAdminRepository {
	listVoices(): Promise<ListeningVoiceInfo[]>;
	uploadMedia(file: File): Promise<ListeningMedia>;
	listAdminSets(
		query?: AdminListeningListQuery
	): Promise<PaginatedResult<AdminListeningSetSummary>>;
	getAdminSet(id: string): Promise<AdminListeningSetDetail>;
	createAdminSet(payload: ListeningSetPayload): Promise<AdminListeningSetDetail>;
	updateAdminSet(id: string, payload: ListeningSetPayload): Promise<AdminListeningSetDetail>;
	deleteAdminSet(id: string): Promise<void>;
	renderAdminSetAudio(id: string): Promise<ListeningRenderAudioData>;
}
