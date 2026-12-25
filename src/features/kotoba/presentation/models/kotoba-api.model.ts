import type { KotobaTopicRecord } from '../../domain/entities/kotoba-api.entity';
import type { KotobaTopic } from '$features/kotoba/domain/entities/kotoba.entity';
import type { KotobaTopicDetail } from '$features/kotoba/domain/entities/kotoba.entity';

export function topicSummary(record: KotobaTopicRecord): KotobaTopic {
	return {
		id: record.id,
		title: record.title,
		level: record.level,
		category: record.category,
		description: record.description,
		vocabularyCount: record.vocabulary_count,
		exerciseCount: record.exercise_count,
		createdAt: Date.parse(record.created_at),
		coverUrl: record.cover_url,
		mediaExpiresAt: record.media_urls_expires_at ?? undefined
	};
}
export function topicDetail(record: KotobaTopicRecord): KotobaTopicDetail {
	return {
		id: record.id,
		title: record.title,
		level: record.level,
		description: record.description,
		coverUrl: record.cover_url,
		mediaExpiresAt: record.media_urls_expires_at ?? undefined,
		vocabulary: (record.vocabulary ?? []).map((word) => ({
			id: word.id,
			kanji: word.kanji,
			hiragana: word.hiragana,
			furigana: word.furigana,
			romaji: word.romaji,
			translation: word.translation,
			example: word.example,
			type: word.type
		}))
	};
}
export function mediaNeedsRefresh(expiresAt?: string | null): boolean {
	if (!expiresAt) return false;
	const parsed = Date.parse(expiresAt);
	return Number.isFinite(parsed) && parsed - Date.now() < 60_000;
}
