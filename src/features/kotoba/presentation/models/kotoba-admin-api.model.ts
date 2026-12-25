import {
	KotobaError,
	type KotobaTopicInput,
	type KotobaTopicRecord
} from '$features/kotoba/domain/entities/kotoba-api.entity';
import type { KotobaRepository } from '$features/kotoba/domain/repositories/kotoba.repository';
import { topicSummary } from '$features/kotoba/presentation/models/kotoba-api.model';
import {
	kotobaAdminWholeWordFurigana,
	type KotobaAdminTopic
} from '$features/kotoba/presentation/models/kotoba-admin.model';

export function kotobaAdminTopic(record: KotobaTopicRecord): KotobaAdminTopic {
	return {
		...topicSummary(record),
		order: record.order_index,
		active: !!record.is_active,
		visible: !!record.is_visible,
		version: record.version ?? 0,
		cover: record.cover_media_id
			? {
					mediaId: record.cover_media_id,
					url: record.cover_url,
					expiresAt: record.media_urls_expires_at ?? undefined,
					file: null
				}
			: null,
		vocabulary: (record.vocabulary ?? []).map((word) => ({
			id: word.id,
			serverId: word.id,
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
export function kotobaAdminTopicPayload(topic: KotobaAdminTopic): KotobaTopicInput {
	return {
		title: topic.title,
		level: topic.level,
		category: topic.category,
		description: topic.description,
		order_index: topic.order,
		is_active: topic.active,
		is_visible: topic.visible,
		cover_media_id: topic.cover?.mediaId ?? '',
		...(topic.id !== 'new' ? { version: topic.version } : {}),
		vocabulary: topic.vocabulary.map((word) => ({
			...(word.serverId ? { id: word.serverId } : {}),
			kanji: word.kanji,
			hiragana: word.hiragana,
			furigana: word.furigana.length ? word.furigana : kotobaAdminWholeWordFurigana(word),
			romaji: word.romaji,
			translation: word.translation,
			example: word.example,
			type: word.type
		}))
	};
}

// Update each successful upload in-place. A retry retains media IDs and Files,
// including when the topic save fails.
export async function saveKotobaAdminTopic(
	repository: Pick<KotobaRepository, 'save' | 'upload'>,
	topic: KotobaAdminTopic,
	progress: (message: string) => void = () => {}
) {
	if (topic.cover && !topic.cover.mediaId && topic.cover.file) {
		progress('Mengunggah cover...');
		const result = await repository.upload('cover', topic.cover.file);
		Object.assign(topic.cover, {
			mediaId: result.id,
			url: result.url,
			expiresAt: result.url_expires_at ?? undefined
		});
	}
	progress('Menyimpan topik...');
	return kotobaAdminTopic(
		await repository.save(topic.id === 'new' ? null : topic.id, kotobaAdminTopicPayload(topic))
	);
}
export function kotobaAdminFieldErrors(
	cause: KotobaError,
	topic: KotobaAdminTopic
): Record<string, string> {
	const fields: Record<string, string> = {};
	for (const [path, message] of Object.entries(cause.fieldErrors)) {
		const word = path.match(/^vocabulary\.(\d+)\.(.+)$/);
		if (word && topic.vocabulary[Number(word[1])])
			fields[`${topic.vocabulary[Number(word[1])].id}.${word[2].replace(/^example\./, '')}`] =
				message;
		else
			fields[path === 'cover_media_id' ? 'cover' : path === 'order_index' ? 'order' : path] =
				message;
	}
	return fields;
}
export function refreshKotobaAdminMedia(topic: KotobaAdminTopic, fresh: KotobaAdminTopic) {
	if (
		topic.cover &&
		fresh.cover &&
		topic.cover.mediaId &&
		topic.cover.mediaId === fresh.cover.mediaId &&
		!topic.cover.file
	) {
		topic.cover.url = fresh.cover.url;
		topic.cover.expiresAt = fresh.cover.expiresAt;
	}
	topic.mediaExpiresAt = fresh.mediaExpiresAt;
}
