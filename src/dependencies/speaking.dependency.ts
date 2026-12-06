import { requestFetch } from '#request-fetch';
import { SpeakingSource } from '$features/speaking/data/sources/speaking.source';
import { SpeakingRepositoryImpl } from '$features/speaking/data/repositories/speaking.repository.impl';
import type { SpeakingRepository } from '$features/speaking/domain/repositories/speaking.repository';

const repository = new SpeakingRepositoryImpl(new SpeakingSource(requestFetch));

export const speakingRepository: SpeakingRepository = repository;
