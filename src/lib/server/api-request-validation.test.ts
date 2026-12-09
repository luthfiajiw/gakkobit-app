import { describe, expect, it } from 'vitest';
import { validateApiRequestBody } from './api-request-validation';

const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
function validate(method: string, path: string, input: unknown) {
	return validateApiRequestBody(
		method,
		path,
		new TextEncoder().encode(JSON.stringify(input)).buffer
	);
}

describe('server request validation', () => {
	it.each(['locked', 'invalid', 42, null, undefined])(
		'rejects invalid lesson status %#',
		(status) => {
			expect(() => validate('PUT', '/api/v1/lessons/lesson/progress', { status })).toThrow();
		}
	);
	it('rejects the unlocked status for module updates', () => {
		expect(() =>
			validate('PUT', '/api/v1/courses/course/modules/module/progress', { status: 'unlocked' })
		).toThrow();
	});
	it('validates and normalizes register payloads', () => {
		const validPayload = {
			display_name: '  User Baru  ',
			email: '  user@example.com  ',
			password: 'password123',
			confirm_password: 'password123'
		};
		const result = validate('POST', '/api/v1/auth/register', validPayload);
		expect(JSON.parse(new TextDecoder().decode(result))).toEqual({
			display_name: 'User Baru',
			email: 'user@example.com',
			password: 'password123',
			confirm_password: 'password123'
		});

		expect(() =>
			validate('POST', '/api/v1/auth/register', {
				...validPayload,
				confirm_password: 'differentpassword'
			})
		).toThrow();

		expect(() =>
			validate('POST', '/api/v1/auth/register', {
				...validPayload,
				password: '123'
			})
		).toThrow();
	});
	it.each([
		null,
		[],
		{},
		{ parent_id: 'invalid', ordered_ids: [id] },
		{ parent_id: id, ordered_ids: [id, id.toUpperCase()] },
		{ parent_id: id, ordered_ids: ['00000000-0000-0000-0000-000000000000'] },
		{ parent_id: id, ordered_ids: Array(32769).fill(id) }
	])('rejects invalid reorder input %#', (input) => {
		for (const path of ['/api/v1/admin/modules/reorder', '/api/v1/admin/lessons/reorder'])
			expect(() => validate('POST', path, input)).toThrow();
	});
	it('normalizes kana metadata before forwarding a PATCH body', () => {
		const result = validate('PATCH', '/api/v1/admin/templates/template', {
			script: 'hiragana',
			character: 'か\u3099',
			romaji: ' ga ',
			source_version: ' test '
		});
		expect(JSON.parse(new TextDecoder().decode(result))).toEqual({
			script: 'hiragana',
			character: 'が',
			romaji: 'ga',
			source_version: 'test'
		});
	});
	it('normalizes legacy lesson content while preserving extra lesson metadata', () => {
		const result = validate('POST', '/api/v1/admin/lessons', {
			title: 'Hiragana',
			slug: 'hiragana',
			module_id: id,
			content: { content: '<p>あ</p>', audio: 'lesson.mp3' }
		});
		expect(JSON.parse(new TextDecoder().decode(result))).toMatchObject({
			content: { content: '<p>あ</p>', tips: '', audio: 'lesson.mp3' }
		});
	});
	it.each([
		['modules', { parent_id: id, ordered_ids: [] }],
		['lessons', { parent_id: id, ordered_ids: [id] }]
	])('validates the %s reorder body before matching content details', (resource, input) => {
		const result = validate('POST', `/api/v1/admin/${resource}/reorder`, input);
		expect(JSON.parse(new TextDecoder().decode(result))).toEqual(input);
	});
	it('validates lesson preview before matching a lesson detail', () => {
		const path = '/api/v1/admin/lessons/preview';
		expect(() => validate('POST', path, { content: { content: 42 } })).toThrow();
		const result = validate('POST', path, { content: { content: '<p>あ</p>', audio: 'a.mp3' } });
		expect(JSON.parse(new TextDecoder().decode(result))).toEqual({
			content: { content: '<p>あ</p>', tips: '', audio: 'a.mp3' }
		});
	});

	it('validates POST /api/v1/srs/enrollments payloads', () => {
		const result = validate('POST', '/api/v1/srs/enrollments', {
			source_type: ' kotoba_topic ',
			source_id: id
		});
		expect(JSON.parse(new TextDecoder().decode(result))).toEqual({
			source_type: 'kotoba_topic',
			source_id: id
		});

		expect(() =>
			validate('POST', '/api/v1/srs/enrollments', { source_type: 'invalid', source_id: id })
		).toThrow();
		expect(() =>
			validate('POST', '/api/v1/srs/enrollments', {
				source_type: 'kanji_set',
				source_id: '00000000-0000-0000-0000-000000000000'
			})
		).toThrow();
	});

	it('validates POST /api/v1/srs/reviews payloads for legacy vocabulary and polymorphic items', () => {
		const legacyResult = validate('POST', '/api/v1/srs/reviews', {
			vocabulary_id: id,
			rating: 3,
			duration_ms: 2400,
			idempotency_key: ' key-1 '
		});
		expect(JSON.parse(new TextDecoder().decode(legacyResult))).toEqual({
			item_type: 'vocabulary',
			item_id: id,
			vocabulary_id: id,
			rating: 3,
			duration_ms: 2400,
			idempotency_key: 'key-1'
		});

		const kanjiResult = validate('POST', '/api/v1/srs/reviews', {
			item_type: 'kanji',
			item_id: id,
			rating: 4,
			duration_ms: 1500,
			idempotency_key: 'key-2'
		});
		expect(JSON.parse(new TextDecoder().decode(kanjiResult))).toEqual({
			item_type: 'kanji',
			item_id: id,
			rating: 4,
			duration_ms: 1500,
			idempotency_key: 'key-2'
		});

		expect(() =>
			validate('POST', '/api/v1/srs/reviews', {
				item_type: 'kanji',
				vocabulary_id: id,
				rating: 3,
				duration_ms: 1000,
				idempotency_key: 'key-3'
			})
		).toThrow();

		expect(() =>
			validate('POST', '/api/v1/srs/reviews', {
				item_type: 'vocabulary',
				item_id: id,
				vocabulary_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
				rating: 3,
				duration_ms: 1000,
				idempotency_key: 'key-4'
			})
		).toThrow();
	});

	it('validates POST /api/v1/practice/complete payloads', () => {
		const result = validate('POST', '/api/v1/practice/complete', {
			kind: ' kanji_practice ',
			item_id: id
		});
		expect(JSON.parse(new TextDecoder().decode(result))).toEqual({
			kind: 'kanji_practice',
			item_id: id
		});

		expect(() =>
			validate('POST', '/api/v1/practice/complete', {
				kind: 'listening_attempt',
				item_id: id
			})
		).toThrow();
		expect(() =>
			validate('POST', '/api/v1/practice/complete', {
				kind: 'grammar_practice',
				item_id: '00000000-0000-0000-0000-000000000000'
			})
		).toThrow();
	});

	it('validates PUT /api/v1/admin/kanji/:id payloads including publish guard', () => {
		const validKanji = {
			level: 'n5',
			order_index: 1,
			meanings_id: [' air ', 'air'],
			onyomi: [' スイ '],
			kunyomi: [' みず '],
			radical_id: 85,
			frequency: 223,
			is_published: true,
			version: 1,
			manual_examples: [
				{
					word: '水曜日',
					reading: 'すいようび',
					furigana: [],
					meaning_id: 'hari Rabu'
				}
			]
		};
		const result = validate('PUT', `/api/v1/admin/kanji/${id}`, validKanji);
		expect(JSON.parse(new TextDecoder().decode(result))).toEqual({
			level: 'N5',
			order_index: 1,
			meanings_id: ['air'],
			onyomi: ['スイ'],
			kunyomi: ['みず'],
			radical_id: 85,
			frequency: 223,
			is_published: true,
			version: 1,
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

		expect(() =>
			validate('PUT', `/api/v1/admin/kanji/${id}`, {
				...validKanji,
				meanings_id: [],
				is_published: true
			})
		).toThrow();

		expect(() =>
			validate('PUT', `/api/v1/admin/kanji/${id}`, {
				...validKanji,
				radical_id: 215
			})
		).toThrow();
	});

	it('validates PUT /api/v1/admin/kanji/radicals/:id payloads', () => {
		const result = validate('PUT', '/api/v1/admin/kanji/radicals/85', { name_id: ' air ' });
		expect(JSON.parse(new TextDecoder().decode(result))).toEqual({ name_id: 'air' });

		expect(() =>
			validate('PUT', '/api/v1/admin/kanji/radicals/85', { name_id: 'a'.repeat(121) })
		).toThrow();
	});

	it('validates POST/PUT /api/v1/admin/grammar/topics payloads', () => {
		const createRes = validate('POST', '/api/v1/admin/grammar/topics', {
			title: ' Izin & Larangan ',
			description: ' Pola N5 ',
			level: 'n5',
			order_index: 1,
			is_published: false
		});
		expect(JSON.parse(new TextDecoder().decode(createRes))).toEqual({
			title: 'Izin & Larangan',
			description: 'Pola N5',
			level: 'N5',
			order_index: 1,
			is_published: false
		});

		expect(() =>
			validate('PUT', `/api/v1/admin/grammar/topics/${id}`, {
				title: 'Izin',
				description: '',
				level: 'N5',
				order_index: 1,
				is_published: true
			})
		).toThrow();
	});

	it('validates POST/PUT /api/v1/admin/grammar/points payloads preserving duplicate tokens', () => {
		const createRes = validate('POST', '/api/v1/admin/grammar/points', {
			topic_id: id,
			level: 'n5',
			pattern: ' 〜てもいい ',
			meaning_short: ' Boleh ',
			formula: [' KK て + もいい '],
			explanation_html: '<p>Test</p>',
			notes_html: '',
			related_point_ids: [],
			order_index: 1,
			is_published: true,
			examples: [
				{
					japanese: 'の本のの中',
					furigana: [],
					indonesian: 'Di dalam buku',
					highlight_text: '',
					highlight_start: 1,
					highlight_end: 2,
					tokens: ['の', '本', 'の', '中'],
					distractors: ['は', 'は']
				}
			]
		});
		const parsed = JSON.parse(new TextDecoder().decode(createRes));
		expect(parsed.examples[0].tokens).toEqual(['の', '本', 'の', '中']);
		expect(parsed.examples[0].distractors).toEqual(['は']);
		expect(parsed.examples[0].highlight_text).toBe('本');

		expect(() =>
			validate('PUT', `/api/v1/admin/grammar/points/${id}`, {
				topic_id: id,
				level: 'N5',
				pattern: '〜てもいい',
				meaning_short: 'Boleh',
				formula: [],
				explanation_html: '',
				notes_html: '',
				related_point_ids: [],
				order_index: 1,
				is_published: false,
				examples: []
			})
		).toThrow();
	});

	it('validates POST /api/v1/admin/readings/preview and POST/PUT /api/v1/admin/readings payloads', () => {
		const previewRes = validate('POST', '/api/v1/admin/readings/preview', {
			body_raw: ' 日本語を勉強します。 ',
			token_overrides: [{ paragraph: 0, sentence: 0, token: 0, gloss_id: ' bahasa Jepang ' }]
		});
		expect(JSON.parse(new TextDecoder().decode(previewRes))).toEqual({
			body_raw: '日本語を勉強します。',
			token_overrides: [{ paragraph: 0, sentence: 0, token: 0, gloss_id: 'bahasa Jepang' }]
		});

		const createRes = validate('POST', '/api/v1/admin/readings', {
			title: ' Belajar Bahasa Jepang ',
			level: 'n5',
			order_index: 1,
			body_raw: '日本語を勉強します。',
			translations: [' Saya belajar bahasa Jepang. '],
			questions: [
				{
					prompt_text: 'Apa yang dipelajari?',
					options: [{ label: 'Bahasa Jepang' }, { label: 'Matematika' }],
					correct_index: 0,
					explanation: 'Teks menyebut 日本語.'
				}
			],
			is_published: true
		});
		const parsed = JSON.parse(new TextDecoder().decode(createRes));
		expect(parsed.level).toBe('N5');
		expect(parsed.questions[0].order_index).toBe(1);

		expect(() =>
			validate('PUT', `/api/v1/admin/readings/${id}`, {
				title: 'Belajar',
				level: 'N5',
				order_index: 1,
				body_raw: '日本語。',
				translations: [],
				questions: [],
				is_published: false
			})
		).toThrow();
	});

	it('validates Choukai student and admin JSON endpoints and passes multipart/bodyless endpoints through', () => {
		const startRes = validate('POST', `/api/v1/listening/sets/${id}/attempts`, {
			mode: 'simulation'
		});
		expect(JSON.parse(new TextDecoder().decode(startRes))).toEqual({ mode: 'simulation' });
		expect(() =>
			validate('POST', `/api/v1/listening/sets/${id}/attempts`, { mode: 'invalid' })
		).toThrow();

		const answerRes = validate('POST', `/api/v1/listening/attempts/${id}/answer`, {
			item_id: id,
			selected_index: 2
		});
		expect(JSON.parse(new TextDecoder().decode(answerRes))).toEqual({
			item_id: id,
			selected_index: 2
		});

		const submitRes = validate('POST', `/api/v1/listening/attempts/${id}/submit`, {
			answers: [{ item_id: id, selected_index: 1 }]
		});
		expect(JSON.parse(new TextDecoder().decode(submitRes))).toEqual({
			answers: [{ item_id: id, selected_index: 1 }]
		});

		const validSet = {
			title: 'N5 Kadai Set 1',
			description: 'Latihan dasar',
			level: 'N5',
			item_type: 'kadai',
			order_index: 1,
			is_published: false,
			items: [
				{
					prompt_text: '女の人は何をしますか。',
					question_position: 'both',
					script: [
						{
							speaker: 'Narator',
							voice: 'ja-JP-NanamiNeural',
							text: '一番。',
							furigana: [],
							pause_ms: 400
						}
					],
					options: [
						{ index: 0, label: '本を読む' },
						{ index: 1, label: '手紙を書く' }
					],
					correct_index: 0,
					explanation_html: '<p>Penjelasan</p>'
				}
			]
		};
		expect(
			JSON.parse(
				new TextDecoder().decode(validate('POST', '/api/v1/admin/listening/sets', validSet))
			)
		).toEqual(validSet);

		expect(() =>
			validate('PUT', `/api/v1/admin/listening/sets/${id}`, validSet)
		).toThrow();

		const updateRes = validate('PUT', `/api/v1/admin/listening/sets/${id}`, {
			...validSet,
			version: 2
		});
		expect(JSON.parse(new TextDecoder().decode(updateRes)).version).toBe(2);

		// Multipart upload and bodyless render-audio must NOT be parsed as JSON
		const binaryBody = new TextEncoder().encode('--boundary\r\nnot-json').buffer;
		expect(validateApiRequestBody('POST', '/api/v1/admin/listening/media', binaryBody)).toBe(
			binaryBody
		);
		const emptyBody = new ArrayBuffer(0);
		expect(
			validateApiRequestBody('POST', `/api/v1/admin/listening/sets/${id}/render-audio`, emptyBody)
		).toBe(emptyBody);
	});

	it('validates POST /api/v1/speaking/results and passes bodyless assessment-token through', () => {
		const result = validate('POST', '/api/v1/speaking/results', {
			source_type: 'kotoba',
			item_key: `word:${id}`,
			level: 'n5',
			reference_text: ' おはようございます ',
			duration_ms: 2400,
			overall_score: 88.5,
			accuracy_score: 90,
			fluency_score: 85,
			completeness_score: 92
		});
		expect(JSON.parse(new TextDecoder().decode(result))).toEqual({
			source_type: 'kotoba',
			item_key: `word:${id}`,
			level: 'N5',
			reference_text: 'おはようございます',
			duration_ms: 2400,
			overall_score: 88.5,
			accuracy_score: 90,
			fluency_score: 85,
			completeness_score: 92
		});

		expect(() =>
			validate('POST', '/api/v1/speaking/results', {
				source_type: 'kotoba',
				item_key: 'bad key with spaces',
				reference_text: 'あ',
				duration_ms: 1000,
				overall_score: 80,
				accuracy_score: 80,
				fluency_score: 80,
				completeness_score: 80
			})
		).toThrow();

		expect(() =>
			validate('POST', '/api/v1/speaking/results', {
				source_type: 'kotoba',
				item_key: `word:${id}`,
				reference_text: 'あ',
				duration_ms: 1000,
				overall_score: 105,
				accuracy_score: 80,
				fluency_score: 80,
				completeness_score: 80
			})
		).toThrow();

		const emptyBody = new ArrayBuffer(0);
		expect(validateApiRequestBody('POST', '/api/v1/speaking/assessment-token', emptyBody)).toBe(
			emptyBody
		);
	});
});

describe.each([
	['courses', { title: 'N5', slug: 'n5', level_id: id, description: null, thumbnail_url: '' }],
	[
		'modules',
		{
			title: 'Kana',
			slug: 'kana',
			course_id: id,
			module_prerequisites: [],
			estimated_minutes: null
		}
	],
	[
		'lessons',
		{
			title: 'Hiragana',
			slug: 'hiragana',
			module_id: id,
			lesson_prerequisites: null,
			content: { content: '<p>あ</p>', tips: '', audio: 'a.mp3' }
		}
	],
	[
		'question-sets',
		{
			title: 'Writing',
			kind: 'practice',
			skill: 'writing',
			lesson_id: id,
			module_id: null,
			passing_score: 80,
			questions: [],
			total_questions: null
		}
	]
] as const)('admin %s payload validation', (resource, input) => {
	it.each(['POST', 'PATCH'])(
		'preserves full valid %s payloads and rejects incomplete payloads',
		(method) => {
			const path = `/api/v1/admin/${resource}${method === 'PATCH' ? '/item' : ''}`;
			const result = validate(method, path, input);
			expect(JSON.parse(new TextDecoder().decode(result))).toEqual(input);
			expect(() => validate(method, path, {})).toThrow();
		}
	);
});

describe('admin levels payload validation', () => {
	it('preserves is_active on full POST and PATCH payloads', () => {
		const payload = {
			code: 'N4',
			name: 'JLPT N4',
			tag: null,
			description: 'Pemula lanjutan',
			order_index: 1,
			price: 99000,
			is_active: false,
			points: ['Poin 1']
		};

		const postResult = validate('POST', '/api/v1/admin/levels', payload);
		expect(JSON.parse(new TextDecoder().decode(postResult))).toEqual(payload);

		const patchResult = validate('PATCH', `/api/v1/admin/levels/${id}`, payload);
		expect(JSON.parse(new TextDecoder().decode(patchResult))).toEqual(payload);
	});

	it('preserves is_active on partial status PATCH payload', () => {
		const patchResult = validate('PATCH', `/api/v1/admin/levels/${id}`, { is_active: false });
		expect(JSON.parse(new TextDecoder().decode(patchResult))).toEqual({ is_active: false });
	});
});
