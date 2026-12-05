import type { KotobaCategory, KotobaLevel } from '../../data/kotoba-topics';
import type { KotobaVocabulary } from '../../data/kotoba-topic-detail';

export type KotobaMediaKind = 'cover';

export interface KotobaMediaRecord {
	id: string;
	kind: KotobaMediaKind;
	url: string;
	url_expires_at?: string | null;
	mime_type: string;
	size_bytes: number;
}
export interface KotobaWordRecord extends KotobaVocabulary {
	order_index: number;
}
export interface KotobaTopicRecord {
	id: string;
	title: string;
	level: KotobaLevel;
	category: KotobaCategory;
	description: string;
	order_index: number;
	is_active?: boolean;
	is_visible?: boolean;
	cover_media_id?: string;
	cover_url: string;
	media_urls_expires_at?: string | null;
	version?: number;
	vocabulary_count: number;
	exercise_count: number;
	created_at: string;
	updated_at: string;
	vocabulary?: KotobaWordRecord[];
}
export interface KotobaTopicInput {
	title: string;
	level: KotobaLevel;
	category: KotobaCategory;
	description: string;
	order_index: number;
	is_active: boolean;
	is_visible: boolean;
	cover_media_id: string;
	version?: number;
	vocabulary: (Omit<KotobaWordRecord, 'id' | 'order_index'> & { id?: string })[];
}
export class KotobaError extends Error {
	constructor(
		public readonly status: number,
		message: string,
		public readonly fieldErrors: Record<string, string> = {}
	) {
		super(message);
	}
}
