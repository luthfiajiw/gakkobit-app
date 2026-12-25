import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type {
	ListeningItemInput,
	ListeningItemType,
	ListeningLevel
} from '$features/listening/domain/entities/listening.entity';
import { ListeningSource } from '$features/listening/data/sources/listening.source';
import { ListeningRepositoryImpl } from '$features/listening/data/repositories/listening.repository.impl';
import {
	AnswerListeningPracticeItemUseCase,
	CreateListeningAdminSetUseCase,
	DeleteListeningAdminSetUseCase,
	GetListeningAdminSetUseCase,
	GetListeningAttemptDetailUseCase,
	GetListeningSetOverviewUseCase,
	ListListeningAdminSetsUseCase,
	ListListeningAdminVoicesUseCase,
	ListListeningSetsUseCase,
	RenderListeningAdminSetAudioUseCase,
	StartListeningAttemptUseCase,
	SubmitListeningAttemptUseCase,
	UpdateListeningAdminSetUseCase,
	UploadListeningAdminMediaUseCase
} from '$features/listening/domain/usecases/listening.usecase';

const repository = new ListeningRepositoryImpl(new ListeningSource(requestFetch));

export const listListeningSetsUseCase = new ListListeningSetsUseCase(repository);
export const getListeningSetOverviewUseCase = new GetListeningSetOverviewUseCase(repository);
export const startListeningAttemptUseCase = new StartListeningAttemptUseCase(repository);
export const answerListeningPracticeItemUseCase = new AnswerListeningPracticeItemUseCase(
	repository
);
export const submitListeningAttemptUseCase = new SubmitListeningAttemptUseCase(repository);
export const getListeningAttemptDetailUseCase = new GetListeningAttemptDetailUseCase(repository);

export const listListeningAdminVoicesUseCase = new ListListeningAdminVoicesUseCase(repository);
export const uploadListeningAdminMediaUseCase = new UploadListeningAdminMediaUseCase(repository);
export const listListeningAdminSetsUseCase = new ListListeningAdminSetsUseCase(repository);
export const getListeningAdminSetUseCase = new GetListeningAdminSetUseCase(repository);
export const createListeningAdminSetUseCase = new CreateListeningAdminSetUseCase(repository);
export const updateListeningAdminSetUseCase = new UpdateListeningAdminSetUseCase(repository);
export const deleteListeningAdminSetUseCase = new DeleteListeningAdminSetUseCase(repository);
export const renderListeningAdminSetAudioUseCase = new RenderListeningAdminSetAudioUseCase(
	repository
);

export interface ListeningGenerationRequest {
	level: ListeningLevel;
	item_type: ListeningItemType;
	topic: string;
	count: number;
	turn_count: number;
	voices: string[];
	source?: string;
	exclude: string[];
}

export interface ListeningGenerationResult {
	title: string;
	description: string;
	items: ListeningItemInput[];
}

export const generateListening = (input: ListeningGenerationRequest, signal: AbortSignal) =>
	requestGeneration<ListeningGenerationResult>(
		requestFetch,
		'/api/v1/admin/listening/ai/generate',
		input,
		signal
	);
