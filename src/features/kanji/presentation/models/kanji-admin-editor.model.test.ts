import { describe, expect, it } from 'vitest';
import type { AdminKanjiDetail } from '../../domain/entities/kanji.entity';
import {
	buildUpdateKanjiPayload,
	createKanjiAdminEditorDraft,
	parseCommaOrLineList
} from './kanji-admin-editor.model';

const sampleAdminDetail: AdminKanjiDetail = {
	id: 'k-1',
	character: '水',
	level: 'N5',
	level_id: 'lvl-n5',
	order_index: 1,
	meanings_id: ['air'],
	meanings_en: ['water'],
	onyomi: ['スイ'],
	kunyomi: ['みず', 'みず-'],
	stroke_count: 4,
	radical: { id: 85, character: '水', name_id: 'air', stroke_count: 4 },
	frequency: 223,
	has_stroke_data: true,
	source_version: '2026-05',
	is_published: false,
	version: 2,
	created_at: '2026-05-10T10:00:00Z',
	updated_at: '2026-05-10T10:00:00Z',
	kotoba_examples: [],
	manual_examples: [
		{
			id: 'ex-1',
			word: '水曜日',
			reading: 'すいようび',
			furigana: [{ text: '水曜日', reading: 'すいようび' }],
			meaning_id: 'hari Rabu',
			order_index: 1
		}
	]
};

describe('kanji-admin-editor.model', () => {
	it('parses comma, Japanese comma, middot, and newline separated unique values', () => {
		expect(parseCommaOrLineList(' air, cairan\nair 、  sungai・laut ')).toEqual([
			'air',
			'cairan',
			'sungai',
			'laut'
		]);
	});

	it('creates draft and builds UpdateKanjiPayload matching backend contract', () => {
		const draft = createKanjiAdminEditorDraft(sampleAdminDetail);
		draft.meaningsIdText = 'air, cairan';
		draft.isPublished = true;
		draft.manualExamples.push({ word: '', reading: '', meaning_id: '' });

		const payload = buildUpdateKanjiPayload(draft);

		expect(payload).toEqual({
			level: 'N5',
			order_index: 1,
			meanings_id: ['air', 'cairan'],
			onyomi: ['スイ'],
			kunyomi: ['みず', 'みず-'],
			radical_id: 85,
			frequency: 223,
			is_published: true,
			version: 2,
			manual_examples: [
				{
					word: '水曜日',
					reading: 'すいようび',
					furigana: [{ text: '水曜日', reading: 'すいようび' }],
					meaning_id: 'hari Rabu',
					order_index: 1
				}
			]
		});
	});
});
