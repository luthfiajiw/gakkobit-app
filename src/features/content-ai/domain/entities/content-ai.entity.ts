import type { Generation } from '$lib/http/ai-generation';

export type GenerationFeature =
	| 'question'
	| 'kotoba'
	| 'reading'
	| 'grammar'
	| 'listening'
	| 'kanji'
	| 'jlpt';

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
