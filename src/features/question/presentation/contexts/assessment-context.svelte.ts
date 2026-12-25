import { createContext } from 'svelte';
import type { AttemptResponse } from '../../domain/entities/question.entity';

export interface AssessmentContext {
	readonly attemptResponse: AttemptResponse | null;
	setAttemptResponse: (response: AttemptResponse) => void;
	clearAttemptResponse: () => void;
}

export function createAssessmentState(): AssessmentContext {
	let attemptResponse = $state<AttemptResponse | null>(null);

	return {
		get attemptResponse() {
			return attemptResponse;
		},
		setAttemptResponse(response) {
			attemptResponse = response;
		},
		clearAttemptResponse() {
			attemptResponse = null;
		}
	};
}

export const [getAssessmentContext, setAssessmentContext] = createContext<AssessmentContext>();

export function tryGetAssessmentContext(): AssessmentContext | null {
	try {
		return getAssessmentContext();
	} catch {
		return null;
	}
}
