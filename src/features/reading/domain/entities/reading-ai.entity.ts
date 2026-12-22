export interface ReadingGenerationRequest {
	source?: string;
	mode: 'full' | 'passage' | 'questions';
	level: string;
	topic?: string;
	body_raw?: string;
	passage_type?: string;
	paragraph_count?: number;
	question_count?: number;
	option_count?: number;
	difficulty: string;
	include_translation: boolean;
	include_explanation: boolean;
	exclude?: string[];
}

export interface GeneratedReadingQuestion {
	prompt_text: string;
	options: { label: string }[];
	correct_index: number;
	explanation: string;
	order_index: number;
	evidence: string;
}

export interface ReadingGenerationResult {
	title: string;
	body_raw: string;
	translations: string[];
	questions: GeneratedReadingQuestion[];
}
