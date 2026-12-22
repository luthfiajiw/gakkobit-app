import { requestFetch } from '#request-fetch';
import { requestGeneration, type Generation } from './ai-generation';

export type GenerationFeature =
	'question' | 'kotoba' | 'reading' | 'grammar' | 'listening' | 'kanji' | 'jlpt';

const endpoints: Record<GenerationFeature, string> = {
	question: '/api/v1/admin/question-sets/ai/generate',
	kotoba: '/api/v1/admin/kotoba/ai/generate',
	reading: '/api/v1/admin/readings/ai/generate',
	grammar: '/api/v1/admin/grammar/ai/generate',
	listening: '/api/v1/admin/listening/ai/generate',
	kanji: '/api/v1/admin/kanji/ai/generate',
	jlpt: '/api/v1/admin/jlpt/questions/ai/generate'
};

export interface AIJob<Request = object, Result = unknown> {
	id: string;
	feature: GenerationFeature | 'review';
	status: 'queued' | 'running' | 'completed' | 'failed';
	created_at: string;
	finished_at?: string;
	error_code?: string;
	error_message?: string;
	topic?: string;
	level?: string;
	target_id?: string;
	usage?: string;
	section?: string;
	mondai_type?: string;
	request?: Request;
	result?: Generation<Result>;
}

export interface AIUsage {
	feature: string;
	model: string;
	attempts: number;
	partial: number;
	failed: number;
	pending: number;
	input_tokens: number;
	output_tokens: number;
	cost_microusd: number;
	valid_count: number;
}

export interface AIReview {
	summary: string;
	findings: {
		severity: 'critical' | 'warning' | 'note';
		quote: string;
		issue: string;
		suggestion: string;
	}[];
}

async function readData<T>(path: string, signal?: AbortSignal) {
	const response = await requestFetch(path, { signal });
	const payload = await response.json().catch(() => null);
	if (!response.ok || !payload?.success)
		throw new Error(payload?.error || 'Data AI tidak dapat dimuat.');
	return payload.data as T;
}

export const listAIJobs = (signal?: AbortSignal) =>
	readData<AIJob[]>('/api/v1/admin/ai/jobs', signal);
export const getAIJob = <Request, Result>(id: string, signal?: AbortSignal) =>
	readData<AIJob<Request, Result>>(`/api/v1/admin/ai/jobs/${encodeURIComponent(id)}`, signal);
export const getAIUsage = (days: number, signal?: AbortSignal) =>
	readData<AIUsage[]>(`/api/v1/admin/ai/usage?days=${days}`, signal);

export async function deleteAIJob(id: string) {
	const response = await requestFetch(`/api/v1/admin/ai/jobs/${encodeURIComponent(id)}`, {
		method: 'DELETE'
	});
	if (!response.ok) {
		const payload = await response.json().catch(() => null);
		throw new Error(payload?.error || 'Pekerjaan tidak dapat dihapus.');
	}
}

export function enqueueGeneration(
	feature: GenerationFeature,
	request: object,
	signal: AbortSignal
) {
	return requestGeneration<AIJob>(
		requestFetch,
		`${endpoints[feature]}?background=1`,
		request,
		signal
	);
}

export function reviewAIContent(
	level: string,
	feature: string,
	content: string,
	signal: AbortSignal
) {
	return requestGeneration<AIReview>(
		requestFetch,
		'/api/v1/admin/ai/review',
		{ level, feature, content },
		signal
	);
}
