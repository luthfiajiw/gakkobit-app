export interface QuestionGenerationRequest {
	source_type: 'topic' | 'text';
	topic?: string;
	source_text?: string;
	level: string;
	count: number;
	difficulty: string;
	option_count: number;
	include_explanation: boolean;
	instruction_language: 'id' | 'ja';
	additional_instruction?: string;
	exclude: string[];
}

export interface GeneratedQuestion {
	question_type: 'multiple_choice';
	prompt_text: string;
	stimulus_text: string;
	stimulus_media_url: null;
	explanation: string | null;
	points: number;
	stroke_template_id: null;
	show_writing_guide: boolean;
	options: { label: string; media_url: null; is_correct: boolean }[];
}
