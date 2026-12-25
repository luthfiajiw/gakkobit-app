import type { QuestionRepository } from '../repositories/question.repository';

export class AbandonQuestionSetAttemptUseCase {
	constructor(private readonly questionRepository: QuestionRepository) {}

	exec(
		questionSetId: string,
		attemptId: string,
		options?: { keepalive?: boolean }
	): Promise<void> {
		return options
			? this.questionRepository.abandonAttempt(questionSetId, attemptId, options)
			: this.questionRepository.abandonAttempt(questionSetId, attemptId);
	}
}
