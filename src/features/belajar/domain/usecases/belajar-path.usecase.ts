import type { LearningPath, PracticeDetail } from '../entities/belajar-path.entity';
import type { LearningPathRepository } from '../repositories/belajar-path.repository';

export class GetLearningPathUseCase {
	constructor(private readonly repository: LearningPathRepository) {}
	exec(course?: string): Promise<LearningPath> {
		return this.repository.path(course);
	}
}

export class GetLearningActivityDetailUseCase {
	constructor(private readonly repository: LearningPathRepository) {}
	exec(id: string): Promise<PracticeDetail> {
		return this.repository.detail(id);
	}
}

export class PerformLearningActivityActionUseCase {
	constructor(private readonly repository: LearningPathRepository) {}
	exec(id: string, action: 'start' | 'skip'): Promise<PracticeDetail> {
		return this.repository.action(id, action);
	}
}

export class StudyLearningActivityItemUseCase {
	constructor(private readonly repository: LearningPathRepository) {}
	exec(id: string, item: string): Promise<PracticeDetail> {
		return this.repository.study(id, item);
	}
}

export class EnrollLearningActivitySrsUseCase {
	constructor(private readonly repository: LearningPathRepository) {}
	exec(id: string): Promise<{ added: number }> {
		return this.repository.enroll(id);
	}
}
