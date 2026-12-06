import { describe, expect, it } from 'vitest';
import {
	ListeningApiError,
	type AdminListeningSetDetail
} from '../../domain/entities/listening.entity';
import {
	buildListeningSetPayload,
	createEmptyListeningItem,
	isListeningServiceUnavailable,
	isListeningVersionConflict,
	listeningDetailToDraft
} from './listening-admin-editor.model';

const sampleDetail: AdminListeningSetDetail = {
	id: '11111111-1111-4111-8111-111111111111',
	title: 'N5 Kadai Set 1',
	description: 'Dialog stasiun',
	level: 'N5',
	level_id: '22222222-2222-4222-8222-222222222222',
	item_type: 'kadai',
	order_index: 3,
	item_count: 1,
	is_published: false,
	version: 4,
	created_at: '2026-01-01T00:00:00Z',
	updated_at: '2026-01-01T00:00:00Z',
	items: [
		{
			id: '33333333-3333-4333-8333-333333333333',
			item_type: 'kadai',
			order_index: 1,
			prompt_text: '女の人は何をしますか。',
			question_position: 'both',
			script: [
				{
					speaker: '女の人',
					voice: 'ja-JP-NanamiNeural',
					text: '切符を買います。',
					furigana: [{ text: '切符', reading: 'きっぷ' }, { text: 'を買います。' }],
					pause_ms: 500
				}
			],
			script_hash: 'abc',
			audio_url: 'https://cdn.example/a.mp3',
			options: [
				{ index: 0, label: '切符を買う' },
				{ index: 1, label: 'お茶を飲む', script_text: 'お茶を飲みます。', voice: 'ja-JP-KeitaNeural' }
			],
			correct_index: 0,
			explanation_html: '<p>Benar</p>',
			created_at: '2026-01-01T00:00:00Z',
			updated_at: '2026-01-01T00:00:00Z'
		}
	]
};

describe('listening-admin-editor.model', () => {
	it('preserves existing item IDs and version on update, and omits item IDs on create', () => {
		const draft = listeningDetailToDraft(sampleDetail, 1);
		// Add a brand new item without id
		const newItem = createEmptyListeningItem('sokuji');
		newItem.promptText = '応答を選んでください。';
		newItem.script[0].text = 'おはようございます。';
		newItem.options = [
			{ ...newItem.options[0], scriptText: 'おはようございます。', voice: 'ja-JP-KeitaNeural' },
			{ ...newItem.options[1], scriptText: 'おやすみなさい。', voice: 'ja-JP-KeitaNeural' }
		];
		draft.items.push(newItem);

		const updateRes = buildListeningSetPayload(draft, true);
		expect(updateRes.fieldErrors).toEqual({});
		expect(updateRes.payload?.version).toBe(4);
		expect(updateRes.payload?.items[0].id).toBe('33333333-3333-4333-8333-333333333333');
		expect(updateRes.payload?.items[1].id).toBeUndefined();
		expect(updateRes.payload?.items[0].script[0].furigana).toEqual([
			{ text: '切符', reading: 'きっぷ' },
			{ text: 'を買います。' }
		]);

		const createRes = buildListeningSetPayload(draft, false);
		expect(createRes.fieldErrors).toEqual({});
		expect(createRes.payload?.version).toBeUndefined();
		expect(createRes.payload?.items[0].id).toBeUndefined();
	});

	it('coerces runtime numeric inputs from Svelte number inputs safely', () => {
		const draft = listeningDetailToDraft(sampleDetail, 1);
		// Simulate Svelte <Input type="number" bind:value /> setting number instead of string
		(draft as unknown as { orderIndex: number }).orderIndex = 5;
		(draft.items[0].script[0] as unknown as { pauseMs: number }).pauseMs = 300;

		const res = buildListeningSetPayload(draft, true);
		expect(res.fieldErrors).toEqual({});
		expect(res.payload?.order_index).toBe(5);
		expect(res.payload?.items[0].script[0].pause_ms).toBe(300);
	});

	it('reports validation errors for empty publish, bad furigana JSON, and empty options', () => {
		const draft = listeningDetailToDraft(null, 1);
		draft.title = 'Draft Kosong';
		draft.isPublished = true;
		draft.items = [];
		const emptyPub = buildListeningSetPayload(draft, false);
		expect(emptyPub.payload).toBeUndefined();
		expect(emptyPub.fieldErrors.items).toBeTruthy();

		const badItem = createEmptyListeningItem('kadai');
		badItem.promptText = 'Q';
		badItem.script[0].text = 'こんにちは';
		badItem.script[0].furiganaJson = '{invalid';
		badItem.options = [
			{ ...badItem.options[0], label: '' },
			{ ...badItem.options[1], label: 'OK' }
		];
		draft.items = [badItem];
		const badRes = buildListeningSetPayload(draft, false);
		expect(badRes.payload).toBeUndefined();
		expect(badRes.fieldErrors['items.0.script.0.furigana']).toBeTruthy();
		expect(badRes.fieldErrors['items.0.options.0.label']).toBeTruthy();
	});

	it('detects 409 conflict and 503 service unavailable errors', () => {
		expect(isListeningVersionConflict(new ListeningApiError(409, 'conflict'))).toBe(true);
		expect(isListeningVersionConflict(new ListeningApiError(400, 'bad'))).toBe(false);
		expect(isListeningServiceUnavailable(new ListeningApiError(503, 'no tts'))).toBe(true);
		expect(isListeningServiceUnavailable(new ListeningApiError(500, 'err'))).toBe(false);
	});
});
