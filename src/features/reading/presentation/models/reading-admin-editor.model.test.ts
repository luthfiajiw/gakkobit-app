import { describe, expect, it } from 'vitest';
import type { AdminReadingDetail } from '../../domain/entities/reading.entity';
import {
	alignTranslationsToParagraphs,
	buildReadingPayload,
	createReadingAdminDraft,
	removeTokenOverride,
	upsertTokenOverride
} from './reading-admin-editor.model';

const sampleDetail: AdminReadingDetail = {
	id: 'r-1',
	title: 'Belajar Bahasa Jepang',
	level: 'N5',
	level_id: 'lvl-n5',
	order_index: 1,
	char_count: 15,
	paragraph_count: 2,
	question_count: 1,
	is_published: true,
	version: 2,
	created_at: '2026-05-10T10:00:00Z',
	updated_at: '2026-05-10T10:00:00Z',
	body_raw: '日本語を勉強します。\n\n楽しいです。',
	annotation: { paragraphs: [] },
	token_overrides: [{ paragraph: 0, sentence: 0, token: 0, gloss_id: 'bahasa Jepang' }],
	translations: ['Saya belajar bahasa Jepang.', 'Menyenangkan.'],
	questions: []
};

describe('reading-admin-editor.model', () => {
	it('omits token_overrides on PUT when body_raw and overrides are untouched', () => {
		const draft = createReadingAdminDraft(sampleDetail);
		draft.title = 'Judul Baru';

		const payload = buildReadingPayload(draft, true);
		expect(payload.version).toBe(2);
		expect('token_overrides' in payload).toBe(false);
	});

	it('includes token_overrides on PUT when overrides are modified or cleared', () => {
		const draft = createReadingAdminDraft(sampleDetail);
		draft.tokenOverrides = upsertTokenOverride(
			draft.tokenOverrides,
			{ paragraph: 0, sentence: 0, token: 0 },
			{ reading: 'にほんご', gloss_id: 'Bahasa Jepang' }
		);
		draft.overridesModified = true;

		const updated = buildReadingPayload(draft, true);
		expect(updated.token_overrides).toEqual([
			{ paragraph: 0, sentence: 0, token: 0, reading: 'にほんご', gloss_id: 'Bahasa Jepang' }
		]);

		draft.tokenOverrides = removeTokenOverride(draft.tokenOverrides, {
			paragraph: 0,
			sentence: 0,
			token: 0
		});
		const cleared = buildReadingPayload(draft, true);
		expect(cleared.token_overrides).toEqual([]);
	});

	it('aligns translations array cleanly to paragraph count', () => {
		expect(alignTranslationsToParagraphs(['P1'], 3)).toEqual(['P1', '', '']);
		expect(alignTranslationsToParagraphs(['P1', 'P2', 'P3'], 2)).toEqual(['P1', 'P2']);
	});
});
