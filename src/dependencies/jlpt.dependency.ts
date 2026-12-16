import { requestFetch } from '#request-fetch';
import { JlptSource } from '$features/jlpt/data/sources/jlpt.source';
import { JlptRepositoryImpl } from '$features/jlpt/data/repositories/jlpt.repository.impl';
import type {
	JlptAdminRepository,
	JlptRepository
} from '$features/jlpt/domain/repositories/jlpt.repository';

const repository = new JlptRepositoryImpl(new JlptSource(requestFetch));

export const jlptRepository: JlptRepository = repository;
export const jlptAdminRepository: JlptAdminRepository = repository;
