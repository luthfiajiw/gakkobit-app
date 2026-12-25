import { requestFetch } from '#request-fetch';
import { SrsSource } from '$features/srs/data/sources/srs.source';
import { SrsRepositoryImpl } from '$features/srs/data/repositories/srs.repository.impl';
import {
	EnrollSrsTopicUseCase,
	EnrollSrsUseCase,
	GetSrsSessionUseCase,
	GetSrsStatsUseCase,
	GetSrsSummaryUseCase,
	GetSrsTopicStatusUseCase,
	ResetSrsTopicUseCase,
	SubmitSrsReviewUseCase
} from '$features/srs/domain/usecases/srs.usecase';

const srsRepository = new SrsRepositoryImpl(new SrsSource(requestFetch));

export const getSrsSummaryUseCase = new GetSrsSummaryUseCase(srsRepository);
export const getSrsSessionUseCase = new GetSrsSessionUseCase(srsRepository);
export const getSrsStatsUseCase = new GetSrsStatsUseCase(srsRepository);
export const submitSrsReviewUseCase = new SubmitSrsReviewUseCase(srsRepository);
export const enrollSrsUseCase = new EnrollSrsUseCase(srsRepository);
export const getSrsTopicStatusUseCase = new GetSrsTopicStatusUseCase(srsRepository);
export const enrollSrsTopicUseCase = new EnrollSrsTopicUseCase(srsRepository);
export const resetSrsTopicUseCase = new ResetSrsTopicUseCase(srsRepository);
