import type { LessonSpeechToken } from '../entities/lesson-speech.entity';
import type { LessonSpeechRepository } from '../repositories/lesson-speech.repository';

export class GetLessonSpeechTokenUseCase {
	constructor(private readonly repository: LessonSpeechRepository) {}
	exec(lessonId: string, signal: AbortSignal): Promise<LessonSpeechToken> {
		return this.repository.getToken(lessonId, signal);
	}
}
