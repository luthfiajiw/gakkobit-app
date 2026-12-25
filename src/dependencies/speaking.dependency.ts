import { requestFetch } from '#request-fetch';
import { SpeakingSource } from '$features/speaking/data/sources/speaking.source';
import { SpeakingRepositoryImpl } from '$features/speaking/data/repositories/speaking.repository.impl';
import {
	GetSpeakingQuotaUseCase,
	IssueSpeakingAssessmentTokenUseCase,
	ListShadowingItemsUseCase,
	RecordSpeakingResultUseCase
} from '$features/speaking/domain/usecases/speaking.usecase';

const speakingRepository = new SpeakingRepositoryImpl(new SpeakingSource(requestFetch));

export const getSpeakingQuotaUseCase = new GetSpeakingQuotaUseCase(speakingRepository);
export const issueSpeakingAssessmentTokenUseCase = new IssueSpeakingAssessmentTokenUseCase(
	speakingRepository
);
export const recordSpeakingResultUseCase = new RecordSpeakingResultUseCase(speakingRepository);
export const listShadowingItemsUseCase = new ListShadowingItemsUseCase(speakingRepository);
