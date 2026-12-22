import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type {
	ListeningItemInput,
	ListeningItemType,
	ListeningLevel
} from '$features/listening/domain/entities/listening.entity';
import { ListeningSource } from '$features/listening/data/sources/listening.source';
import { ListeningRepositoryImpl } from '$features/listening/data/repositories/listening.repository.impl';
import type {
	ListeningAdminRepository,
	ListeningRepository
} from '$features/listening/domain/repositories/listening.repository';

const repository = new ListeningRepositoryImpl(new ListeningSource(requestFetch));

export const listeningRepository: ListeningRepository = repository;
export const listeningAdminRepository: ListeningAdminRepository = repository;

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
