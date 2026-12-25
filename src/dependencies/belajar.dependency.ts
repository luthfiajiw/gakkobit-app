import { requestFetch } from '#request-fetch';
import { LearningPathRepositoryImpl } from '$features/belajar/data/repositories/belajar-path.repository';
import {
	EnrollLearningActivitySrsUseCase,
	GetLearningActivityDetailUseCase,
	GetLearningPathUseCase,
	PerformLearningActivityActionUseCase,
	StudyLearningActivityItemUseCase
} from '$features/belajar/domain/usecases/belajar-path.usecase';

export const learningPathRepository = new LearningPathRepositoryImpl(requestFetch);

export const getLearningPathUseCase = new GetLearningPathUseCase(learningPathRepository);
export const getLearningActivityDetailUseCase = new GetLearningActivityDetailUseCase(
	learningPathRepository
);
export const performLearningActivityActionUseCase = new PerformLearningActivityActionUseCase(
	learningPathRepository
);
export const studyLearningActivityItemUseCase = new StudyLearningActivityItemUseCase(
	learningPathRepository
);
export const enrollLearningActivitySrsUseCase = new EnrollLearningActivitySrsUseCase(
	learningPathRepository
);
