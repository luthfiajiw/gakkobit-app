import { requestFetch } from '#request-fetch';
import { ReadingSource } from '$features/reading/data/sources/reading.source';
import { ReadingRepositoryImpl } from '$features/reading/data/repositories/reading.repository.impl';
import type {
	ReadingAdminRepository,
	ReadingRepository
} from '$features/reading/domain/repositories/reading.repository';

const repository = new ReadingRepositoryImpl(new ReadingSource(requestFetch));

export const readingRepository: ReadingRepository = repository;
export const readingAdminRepository: ReadingAdminRepository = repository;
