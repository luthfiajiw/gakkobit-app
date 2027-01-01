import assert from 'node:assert/strict';

const question = {
	question_type: 'multiple_choice',
	prompt_text: 'Pilih bacaan yang tepat.',
	stimulus_text: '学校',
	stimulus_media_url: null,
	explanation: '学校 dibaca がっこう.',
	points: 1,
	stroke_template_id: null,
	show_writing_guide: false,
	options: [
		{ label: 'がっこう', is_correct: true, media_url: null },
		{ label: 'がこう', is_correct: false, media_url: null }
	]
};

const baseReading = '九時に駅で会います。';
const kanjiId = '0b2f8042-275c-449b-b73d-c29fe711bc2f';
const packageId = '323df542-238b-43de-b7ca-28b9edacd382';
const mockPrompt = '「駅」の読み方を選んでください。';
const sessions = [
	{
		id: 'moji',
		session_code: 'moji_goi',
		title: 'Moji・Goi',
		order_index: 0,
		duration_minutes: 20,
		questions: []
	},
	{
		id: 'choukai',
		session_code: 'choukai',
		title: 'Choukai',
		order_index: 1,
		duration_minutes: 30,
		questions: []
	}
];

export function createAIFixture() {
	let questionCalls = 0;
	const jobs = new Map();
	return async (request, response, url) => {
		const path = url.pathname;
		const send = (body, status = 200) => {
			response.writeHead(status, { 'Content-Type': 'application/json' });
			response.end(JSON.stringify(body));
			return true;
		};
		if (request.method === 'GET' && path === '/api/v1/admin/readings') {
			return send({ success: true, data: [] });
		}
		if (request.method === 'GET') {
			if (path === '/api/v1/admin/listening/sets' || path === '/api/v1/admin/jlpt/questions') {
				return send({
					success: true,
					data: [],
					meta: { page: 1, limit: 100, total: 0, total_pages: 1 }
				});
			}
			if (path === `/api/v1/admin/kanji/${kanjiId}`) {
				return send({
					success: true,
					data: {
						id: kanjiId,
						character: '学',
						level: 'N5',
						order_index: 1,
						meanings_id: ['Belajar'],
						meanings_en: ['learn'],
						onyomi: ['ガク'],
						kunyomi: ['まなぶ'],
						stroke_count: 8,
						source_version: 'Fixture',
						is_published: false,
						version: 1,
						kotoba_examples: [],
						manual_examples: []
					}
				});
			}
			if (path === `/api/v1/admin/jlpt/packages/${packageId}`) {
				return send({
					success: true,
					data: {
						id: packageId,
						title: 'Paket Fixture',
						level: 'N5',
						code: 'fixture',
						description: '',
						order_index: 1,
						is_published: false,
						is_free_teaser: false,
						total_questions: 0,
						total_duration_minutes: 50,
						version: 1,
						sessions
					}
				});
			}
			if (path === '/api/v1/admin/ai/jobs')
				return send({ success: true, data: [...jobs.values()] });
			if (path.startsWith('/api/v1/admin/ai/jobs/'))
				return send({ success: true, data: jobs.get(path.split('/').at(-1)) });
			if (path === '/api/v1/admin/ai/usage') return send({ success: true, data: [] });
		}
		if (
			request.method === 'POST' &&
			path === `/api/v1/admin/jlpt/packages/${packageId}/suggest-questions`
		) {
			return send({
				success: true,
				data: {
					sessions: [
						{
							...sessions[0],
							questions: [
								{
									question_id: 'q-fixture',
									section: 'moji_goi',
									mondai_type: 'kanji_yomi',
									order_index: 0,
									points_weight: 1,
									prompt_text: mockPrompt
								}
							]
						},
						sessions[1]
					],
					shortages: [
						{ session_code: 'choukai', section: 'choukai', mondai_type: 'kadai_rikai', missing: 1 }
					]
				}
			});
		}
		if (request.method === 'POST' && path === '/api/v1/admin/ai/review') {
			return send({
				success: true,
				data: { summary: 'Periksa apakah partikel sesuai.', findings: [] },
				meta: { requested_count: 1, generated_count: 1, valid_count: 1 }
			});
		}
		if (request.method === 'POST' && path === '/api/v1/admin/readings/preview') {
			return send({ success: true, data: { paragraph_count: 1, annotation: { paragraphs: [] } } });
		}
		if (request.method !== 'POST' || !path.endsWith('/ai/generate')) return false;
		let body;
		try {
			body = JSON.parse(
				await Array.fromAsync(request).then((parts) => Buffer.concat(parts).toString())
			);
		} catch (error) {
			if (request.destroyed) return true;
			throw error;
		}
		let data;
		switch (path) {
			case '/api/v1/admin/question-sets/ai/generate':
				if (questionCalls++ === 0) return send({ success: false, error: 'Kuota AI habis.' }, 429);
				data = {
					questions: [
						body.exclude.includes(`${question.prompt_text}\n${question.stimulus_text}`)
							? { ...question, prompt_text: 'Baca kata ini.' }
							: question
					]
				};
				break;
			case '/api/v1/admin/kotoba/ai/generate':
				data = {
					title: '',
					description: '',
					vocabulary: [
						{
							kanji: '学校',
							hiragana: 'がっこう',
							romaji: 'gakkou',
							translation: 'Sekolah',
							type: 'noun',
							furigana: [{ text: '学校', reading: 'がっこう' }],
							example: { japanese: '学校へ行きます。', indonesian: 'Pergi ke sekolah.' }
						}
					]
				};
				break;
			case '/api/v1/admin/readings/ai/generate':
				data = {
					title: '日曜日',
					body_raw: baseReading,
					translations: ['Bertemu di stasiun pada jam sembilan.'],
					questions: [
						{
							prompt_text: '何時ですか。',
							options: [{ label: '九時' }, { label: '十時' }],
							correct_index: 0,
							explanation: 'Jam sembilan.',
							order_index: 1,
							evidence: baseReading
						}
					]
				};
				break;
			case '/api/v1/admin/grammar/ai/generate':
				data = {
					meaning_short: 'Ingin melakukan',
					formula: ['V ます + たい'],
					explanation_html: '<p>Ungkapan keinginan.</p>',
					notes_html: '',
					examples: [
						{
							japanese: '水を飲みたいです。',
							indonesian: 'Saya ingin minum air.',
							highlight_text: 'たいです',
							tokens: ['水', 'を', '飲み', 'たい', 'です。'],
							distractors: ['たく'],
							furigana: [
								{ text: '水', reading: 'みず' },
								{ text: 'を飲みたいです。', reading: '' }
							]
						}
					]
				};
				break;
			case '/api/v1/admin/listening/ai/generate':
				data = {
					title: 'Di stasiun',
					description: 'Dengarkan rencana perjalanan.',
					items: [
						{
							prompt_text: 'どこで会いますか。',
							question_position: 'both',
							correct_index: 0,
							explanation_html: '<p>Bertemu di stasiun.</p>',
							script: [
								{
									speaker: 'A',
									voice: 'ja-JP-NanamiNeural',
									text: '駅で会います。',
									pause_ms: 300,
									furigana: []
								}
							],
							options: [
								{ label: '駅', index: 0 },
								{ label: '学校', index: 1 }
							]
						}
					]
				};
				break;
			case '/api/v1/admin/kanji/ai/generate':
				data = {
					meanings_id: ['Mempelajari'],
					examples: [
						{
							word: '学校',
							reading: 'がっこう',
							meaning_id: 'Sekolah',
							furigana: [{ text: '学校', reading: 'がっこう' }]
						}
					]
				};
				break;
			case '/api/v1/admin/jlpt/questions/ai/generate':
				data = {
					questions: [
						{
							question: {
								level: body.level,
								usage: body.usage,
								section: body.section,
								mondai_type: body.mondai_type,
								prompt_text: mockPrompt,
								prompt_html: '',
								explanation_html: '<p>Bacaan えき.</p>',
								audio_script: [],
								correct_index: 0,
								options: [
									{ label: 'えき' },
									{ label: 'えい' },
									{ label: 'えさ' },
									{ label: 'いき' }
								]
							},
							difficulty: 'easy',
							difficulty_rationale: 'Menggunakan kosakata N5 yang umum.'
						}
					]
				};
				break;
			default:
				return send({ success: false, error: 'Rute AI tidak dikenal.' }, 404);
		}
		const result = {
			success: true,
			data,
			meta: {
				requested_count: body.count ?? body.question_count,
				generated_count: 1,
				valid_count: 1
			}
		};
		if (url.searchParams.get('background') === '1') {
			const feature = path.includes('/question-sets/')
				? 'question'
				: path.includes('/readings/')
					? 'reading'
					: 'kotoba';
			const job = {
				id: crypto.randomUUID(),
				feature,
				status: 'completed',
				topic: body.topic,
				level: body.level,
				created_at: new Date().toISOString(),
				request: body,
				result
			};
			jobs.set(job.id, job);
			return send(
				{
					success: true,
					data: job,
					meta: { requested_count: 0, generated_count: 0, valid_count: 0 }
				},
				202
			);
		}
		return send(result);
	};
}

export async function testAIGeneration(page, origin, lesson, module) {
	const open = async (path, title) => {
		await page.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
		const heading = page.getByRole('heading', { name: title, exact: true });
		const trigger = page
			.locator('header')
			.filter({ has: heading })
			.getByRole('button', { name: 'Buat dengan AI' });
		await trigger.waitFor();
		assert.equal(await trigger.getAttribute('data-variant'), 'secondary');
		const titleBox = await heading.boundingBox();
		const buttonBox = await trigger.boundingBox();
		assert(
			titleBox &&
				buttonBox &&
				buttonBox.x > titleBox.x &&
				buttonBox.y < titleBox.y + titleBox.height &&
				buttonBox.y + buttonBox.height > titleBox.y,
			`${title}: the AI button should share the page title row`
		);
		await trigger.click();
		const dialog = page.getByRole('dialog');
		assert.equal(await dialog.getAttribute('data-slot'), 'dialog-content');
		const footer = dialog.locator('[data-slot="dialog-footer"]');
		const cancel = footer.getByRole('button', { name: 'Batal', exact: true });
		const generate = footer.getByRole('button', { name: 'Buat draf', exact: true });
		assert.equal(await generate.getAttribute('data-variant'), 'default');
		const cancelBox = await cancel.boundingBox();
		const generateBox = await generate.boundingBox();
		assert(cancelBox && generateBox && generateBox.x >= cancelBox.x + cancelBox.width);
		return dialog;
	};
	const apply = async (dialog) => {
		await dialog.getByRole('button', { name: 'Masukkan ke editor' }).click();
		await dialog.waitFor({ state: 'hidden' });
	};

	let dialog = await open(
		`/admin/content/lesson/${lesson.id}?tab=questions&set=new`,
		'Buat Question Set'
	);
	await dialog.getByRole('textbox', { name: 'Topik', exact: true }).fill('Sekolah');
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByRole('alert').filter({ hasText: 'Kuota AI habis.' }).waitFor();
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByText(question.prompt_text).waitFor();
	assert.equal(
		await page.getByRole('heading', { name: 'Soal (0)', includeHidden: true }).count(),
		1
	);
	await dialog.getByRole('button', { name: 'Buat ulang item 1' }).click();
	await dialog.getByText('Baca kata ini.').waitFor();
	await apply(dialog);
	await page
		.getByRole('article', { name: 'Soal 1', exact: true })
		.getByText('Baca kata ini.', { exact: true })
		.waitFor();

	dialog = await open('/admin/kotoba/new', 'Buat Topik Kotoba');
	await dialog.getByRole('combobox', { name: 'Mode', exact: true }).click();
	await page.getByRole('option', { name: 'Lengkapi daftar kata', exact: true }).click();
	await dialog.getByLabel(/Kata Jepang/).fill('学校');
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByText('Pergi ke sekolah.', { exact: true }).waitFor();
	await apply(dialog);
	assert.equal(await page.getByLabel(/Kata Jepang \(Kanji \/ Kana\)/).inputValue(), '学校');

	dialog = await open('/admin/dokkai/new', 'Buat Bacaan Dokkai');
	await dialog.getByRole('textbox', { name: 'Topik', exact: true }).fill('Hari Minggu');
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByText('何時ですか。', { exact: true }).waitFor();
	const annotation = page.waitForResponse(
		(response) => new URL(response.url()).pathname === '/api/v1/admin/readings/preview'
	);
	await apply(dialog);
	assert.equal((await annotation).status(), 200);
	assert.equal(await page.getByLabel('Judul Bacaan').inputValue(), '日曜日');
	assert.equal(
		await page
			.locator('textarea')
			.evaluateAll((areas) =>
				areas.some((area) => area.value === 'Bertemu di stasiun pada jam sembilan.')
			),
		true
	);
	dialog = await open('/admin/bunpou/points/new', 'Buat Pola Tata Bahasa');
	await dialog.getByLabel('Pola Jepang').fill('〜たいです');
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByText('Saya ingin minum air.', { exact: true }).waitFor();
	await apply(dialog);
	assert.equal(await page.getByLabel('Arti Singkat').inputValue(), 'Ingin melakukan');
	assert.equal(
		await page.getByLabel('Kalimat Jepang', { exact: true }).inputValue(),
		'水を飲みたいです。'
	);

	dialog = await open('/admin/choukai/new', 'Tambah Set Choukai');
	await dialog.getByLabel('Situasi', { exact: true }).fill('Stasiun');
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByText('どこで会いますか。', { exact: true }).waitFor();
	await apply(dialog);
	assert.equal(await page.getByLabel('Judul Set *', { exact: true }).inputValue(), 'Di stasiun');

	dialog = await open(`/admin/kanji/${kanjiId}`, 'Edit Kanji 学');
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByText('学校 (がっこう) — Sekolah').waitFor();
	await apply(dialog);
	assert.equal(
		await page.getByLabel(/^Arti Bahasa Indonesia/).inputValue(),
		'Belajar, Mempelajari'
	);
	assert.equal(await page.getByLabel('Kata (Kanji)').inputValue(), '学校');

	dialog = await open('/admin/jlpt/questions/new?usage=placement&level=N5', 'Tambah Soal JLPT');
	await dialog.getByLabel('Topik').fill('Perjalanan');
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByText(mockPrompt, { exact: true }).waitFor();
	await apply(dialog);
	assert.equal(
		await page.getByRole('combobox', { name: 'Penggunaan', exact: true }).innerText(),
		'Placement Test'
	);
	assert.equal(await page.getByLabel('Teks Pertanyaan (Wajib)').inputValue(), mockPrompt);
	assert.equal(await page.getByLabel('Soal Aktif').isChecked(), false);

	await page.goto(`${origin}/admin/jlpt/packages/${packageId}`, { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Susun dari Bank Soal' }).click();
	dialog = page.getByRole('dialog');
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByText(mockPrompt, { exact: true }).waitFor();
	await apply(dialog);
	await page.getByText(mockPrompt, { exact: true }).waitFor();
	assert.match(
		await page.getByRole('link', { name: 'Buka Editor AI' }).getAttribute('href'),
		/section=choukai&mondai=kadai_rikai/
	);

	await page.goto(`${origin}/admin/ai`, { waitUntil: 'networkidle' });
	await page.getByLabel('Topik (satu per baris)').fill('Perjalanan');
	await page
		.getByLabel('Impor teks UTF-8 (TXT, Markdown, CSV)')
		.first()
		.setInputFiles({
			name: 'materi.txt',
			mimeType: 'text/plain',
			buffer: Buffer.from(baseReading)
		});
	await page.waitForFunction(
		(text) => [...document.querySelectorAll('textarea')].some((area) => area.value === text),
		baseReading
	);
	await page.getByLabel('Question Sets', { exact: true }).check();
	await page.getByRole('button', { name: 'Masukkan ke antrean' }).click();
	await page.getByText('3 dari 3 pekerjaan masuk antrean.').waitFor();
	await page.getByRole('button', { name: 'Pratinjau di editor' }).click();
	const targetDialog = page.getByRole('dialog', { name: 'Pilih tujuan question set' });
	await targetDialog.getByLabel('Jenis question set').click();
	await page.getByRole('option', { name: 'Ujian module', exact: true }).click();
	await targetDialog.getByRole('combobox', { name: 'Module tujuan' }).fill(module.title);
	await page.getByRole('option', { name: `${module.title} · ${module.slug}`, exact: true }).click();
	await targetDialog.getByRole('button', { name: 'Buka editor' }).click();
	await page.waitForURL(
		(url) =>
			url.pathname.endsWith(`/module/${module.id}`) && url.searchParams.get('tab') === 'questions'
	);
	dialog = page.getByRole('dialog');
	await dialog.getByText(question.prompt_text).waitFor();
	await apply(dialog);
	await page
		.getByRole('article', { name: 'Soal 1', exact: true })
		.getByText(question.prompt_text, { exact: true })
		.waitFor();
	const payload = JSON.parse(
		await page.locator('#question-set-form input[name="payload"]').inputValue()
	);
	assert.equal(payload.kind, 'final_exam');
	assert.equal(payload.module_id, module.id);
	assert.equal(payload.lesson_id, null);
	await page.waitForURL((url) => !url.searchParams.has('ai_job') && !url.searchParams.has('set'));
	await page.getByRole('tab', { name: 'Detail Module' }).click();
	await page.getByRole('tab', { name: 'Ujian Akhir' }).click();
	assert.equal(await page.getByRole('dialog').count(), 0);
	await page.goto(`${origin}/admin/ai`, { waitUntil: 'networkidle' });
	const readingJob = page
		.getByRole('link', { name: 'Pratinjau di editor' })
		.and(page.locator('a[href*="/admin/dokkai/new?ai_job="]'));
	await readingJob.click();
	dialog = page.getByRole('dialog');
	await dialog.getByText('何時ですか。', { exact: true }).waitFor();
	await dialog.getByRole('button', { name: 'Tinjau dengan AI' }).click();
	await dialog.getByText('Periksa apakah partikel sesuai.').waitFor();
	await apply(dialog);
	assert.equal(await page.getByLabel('Judul Bacaan').inputValue(), '日曜日');
	console.log(
		'PASS: AI previews, editor handoff, mock suggestions, and queued generation across modules.'
	);
}
