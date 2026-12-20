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

export function createAIFixture() {
	let questionCalls = 0;
	return async (request, response, path) => {
		const send = (body, status = 200) => {
			response.writeHead(status, { 'Content-Type': 'application/json' });
			response.end(JSON.stringify(body));
			return true;
		};
		if (request.method === 'GET' && path === '/api/v1/admin/readings') {
			return send({ success: true, data: [] });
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
			default:
				return send({ success: false, error: 'Rute AI tidak dikenal.' }, 404);
		}
		return send({
			success: true,
			data,
			meta: {
				requested_count: body.count ?? body.question_count,
				generated_count: 1,
				valid_count: 1
			}
		});
	};
}

export async function testAIGeneration(page, origin) {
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

	let dialog = await open('/admin/content/question_set/new', 'Buat Question Set');
	await dialog.getByRole('textbox', { name: 'Topik', exact: true }).fill('Sekolah');
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByRole('alert').filter({ hasText: 'Kuota AI habis.' }).waitFor();
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByText(question.prompt_text).waitFor();
	assert.equal(await page.getByRole('heading', { name: 'Soal (0)', includeHidden: true }).count(), 1);
	await dialog.getByRole('button', { name: 'Buat ulang item 1' }).click();
	await dialog.getByText('Baca kata ini.').waitFor();
	await apply(dialog);
	assert.equal(await page.getByLabel('Instruksi', { exact: true }).inputValue(), 'Baca kata ini.');

	dialog = await open('/admin/kotoba/new', 'Buat Topik Kotoba');
	await dialog.getByLabel('Mode').selectOption('from_list');
	await dialog.getByLabel(/Kata Jepang/).fill('学校');
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByText('Pergi ke sekolah.', { exact: true }).waitFor();
	await apply(dialog);
	assert.equal(await page.getByLabel(/Kata Jepang \(Kanji \/ Kana\)/).inputValue(), '学校');

	dialog = await open('/admin/dokkai/new', 'Buat Bacaan Dokkai');
	await dialog.getByRole('textbox', { name: 'Topik', exact: true }).fill('Hari Minggu');
	await dialog.getByRole('button', { name: 'Buat draf' }).click();
	await dialog.getByText('何時ですか。', { exact: true }).waitFor();
	const annotation = page.waitForResponse((response) =>
		new URL(response.url()).pathname === '/api/v1/admin/readings/preview'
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
	console.log('PASS: AI generation preview and editor apply in Question Sets, Kotoba, and Dokkai.');
}
