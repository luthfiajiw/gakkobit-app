import type { LearningPath, PracticeDetail } from '../entities/belajar-path.entity';

export interface LearningPathRepository {
	path(course?: string): Promise<LearningPath>;
	detail(id: string): Promise<PracticeDetail>;
	action(id: string, action: 'start' | 'skip'): Promise<PracticeDetail>;
	study(id: string, item: string): Promise<PracticeDetail>;
	enroll(id: string): Promise<{ added: number }>;
}
