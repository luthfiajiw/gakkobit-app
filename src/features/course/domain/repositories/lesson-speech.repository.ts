import type { LessonSpeechToken } from '../entities/lesson-speech.entity';

export interface LessonSpeechRepository {
	getToken(lessonId: string, signal: AbortSignal): Promise<LessonSpeechToken>;
}
