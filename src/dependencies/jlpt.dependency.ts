import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type {
	JlptAdminPackageSession,
	JlptAdminQuestionPayload,
	JlptMondaiType,
	JlptQuestionLevel,
	JlptQuestionUsage,
	JlptSection
} from '$features/jlpt/domain/entities/jlpt.entity';
import { JlptSource } from '$features/jlpt/data/sources/jlpt.source';
import { JlptRepositoryImpl } from '$features/jlpt/data/repositories/jlpt.repository.impl';
import type {
	JlptAdminRepository,
	JlptRepository
} from '$features/jlpt/domain/repositories/jlpt.repository';

const repository = new JlptRepositoryImpl(new JlptSource(requestFetch));

export const jlptRepository: JlptRepository = repository;
export const jlptAdminRepository: JlptAdminRepository = repository;

export interface JlptGenerationRequest {
	level: JlptQuestionLevel;
	section: JlptSection;
	mondai_type: JlptMondaiType;
	usage: JlptQuestionUsage;
	topic: string;
	source: string;
	count: number;
	difficulty: string;
	stimulus_group_id?: string;
	exclude?: string[];
}

export interface JlptGenerationDraft {
	question: Omit<JlptAdminQuestionPayload, 'audio_pause_sec'>;
	difficulty: 'easy' | 'medium' | 'hard';
	difficulty_rationale: string;
}

export const generateJlpt = (input: JlptGenerationRequest, signal: AbortSignal) =>
	requestGeneration<{ questions: JlptGenerationDraft[] }>(
		requestFetch,
		'/api/v1/admin/jlpt/questions/ai/generate',
		input,
		signal
	);

export interface JlptPackageSuggestion {
	sessions: JlptAdminPackageSession[];
	shortages: {
		session_code: JlptAdminPackageSession['session_code'];
		section: JlptSection;
		mondai_type: JlptMondaiType;
		missing: number;
	}[];
}

export async function suggestJlptPackage(
	id: string,
	perMondai: number,
	sessions: JlptAdminPackageSession[],
	signal: AbortSignal
) {
	const response = await requestFetch(`/api/v1/admin/jlpt/packages/${id}/suggest-questions`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			per_mondai: perMondai,
			sessions: sessions.map((session) => ({
				session_code: session.session_code,
				questions: session.questions.map(({ question_id, order_index, points_weight }) => ({
					question_id,
					order_index,
					points_weight
				}))
			}))
		}),
		signal
	});
	const payload = await response.json();
	if (!response.ok || !payload.success)
		throw new Error(payload.error || 'Gagal menyusun saran paket.');
	return payload.data as JlptPackageSuggestion;
}
