import type { KotobaType, KotobaVocabulary } from '../../data/kotoba-topic-detail';

export interface KotobaGenerationRequest {
	source?: string;
	mode: 'generate_topic' | 'generate_vocabulary' | 'from_list';
	topic?: string;
	level: string;
	count: number;
	types?: KotobaType[];
	words?: string[];
	exclude: string[];
}

export type GeneratedVocabulary = Omit<KotobaVocabulary, 'id'>;

export interface KotobaGenerationResult {
	title: string;
	description: string;
	vocabulary: GeneratedVocabulary[];
}
