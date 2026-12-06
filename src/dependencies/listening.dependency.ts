import { requestFetch } from '#request-fetch';
import { ListeningSource } from '$features/listening/data/sources/listening.source';
import { ListeningRepositoryImpl } from '$features/listening/data/repositories/listening.repository.impl';
import type {
	ListeningAdminRepository,
	ListeningRepository
} from '$features/listening/domain/repositories/listening.repository';

const repository = new ListeningRepositoryImpl(new ListeningSource(requestFetch));

export const listeningRepository: ListeningRepository = repository;
export const listeningAdminRepository: ListeningAdminRepository = repository;
