import assert from 'node:assert/strict';
import { join } from 'node:path';
import { closeLessonEditor, lessonHTMLValue, openLessonEditor } from './admin-lesson-editor.mjs';

export async function testQuestionSets({
	page,
	origin,
	screenshotDir,
	lessons,
	modules,
	set,
	otherPractice,
	exam,
	archivedSet,
	mutations,
	allBackendRequests,
	failMutation
}) {
	const lessonUrl = `${origin}/admin/content/lesson/${lessons[0].id}`;
	const moduleUrl = `${origin}/admin/content/module/${modules[0].id}`;
	const setEndpoint = '/api/v1/admin/question-sets';
	const tab = (name) => page.getByRole('tab', { name, exact: true });
	const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' });
	const title = page.getByLabel('Judul set', { exact: true });
	const question = page.getByRole('article', { name: 'Soal 1', exact: true });
	const addDialog = page.getByRole('dialog', { name: 'Tambah Soal', exact: true });
	const editDialog = page.getByRole('dialog', { name: 'Edit Soal 1', exact: true });
	const instruction = (dialog) => dialog.getByRole('textbox', { name: 'Instruksi', exact: true });
	const commitQuestion = async (dialog) => {
		await dialog.getByRole('button', { name: 'Simpan Soal', exact: true }).click();
		await hidden(dialog);
	};
	const setForm = page.locator('#question-set-form');
	const row = (name) => page.getByRole('row').filter({ hasText: name });
	const menu = async (name, action) => {
		await row(name)
			.getByRole('button', { name: /Aksi question set/ })
			.click();
		await page.getByRole('menuitem', { name: action }).click();
	};
	const closeEditor = () => button(/Kembali ke daftar/i).click();
	const visible = (text) => page.getByText(text).waitFor({ state: 'visible' });
	const hidden = (locator) => locator.waitFor({ state: 'hidden' });

	await page.goto(`${origin}/admin`, { waitUntil: 'networkidle' });
	assert.equal(await page.getByRole('button', { name: 'Question Sets' }).count(), 0);
	assert.equal((await page.goto(`${origin}/admin/question-sets`)).status(), 404);
	await page.goto(`${origin}/admin/content/question_set/${set.id}`);
	await page.waitForURL(`${origin}/admin`);

	await page.goto(`${origin}/admin/content/lesson/new`, { waitUntil: 'networkidle' });
	assert(await tab('Question Sets').isDisabled());
	assert(await tab('Latihan pendukung').isDisabled());

	const reads = allBackendRequests.length;
	await page.goto(lessonUrl, { waitUntil: 'networkidle' });
	assert.equal(await tab('Materi').getAttribute('aria-selected'), 'true');
	assert(!allBackendRequests.slice(reads).some((path) => path.startsWith(setEndpoint)));
	const html = '<p>Perubahan materi yang belum disimpan.</p>';
	await openLessonEditor(page);
	await page.getByLabel('Kode HTML', { exact: true }).fill(html);
	await closeLessonEditor(page);
	await tab('Materi').press('ArrowRight');
	assert(await tab('Question Sets').evaluate((el) => el === document.activeElement));
	assert.equal(await tab('Materi').getAttribute('aria-selected'), 'true');
	await tab('Question Sets').press('Enter');
	await row(set.title).waitFor();
	assert(!(await row(otherPractice.title).count()));
	assert(!(await row(exam.title).count()));
	assert(
		allBackendRequests.slice(reads).some((path) => {
			const request = new URL(path, origin);
			return (
				request.pathname === setEndpoint && request.searchParams.get('lesson_id') === lessons[0].id
			);
		})
	);
	await page.screenshot({ path: join(screenshotDir, 'lesson-question-sets.png') });

	await button('Buat Question Set').click();
	await title.fill('Latihan untuk versi pertama');
	const writesBeforeQuestion = mutations.length;
	await button('Tambah Soal').click();
	await instruction(addDialog).fill('Soal baru yang dibatalkan');
	await instruction(addDialog).press('Escape');
	await hidden(addDialog);
	await page.getByRole('heading', { name: 'Soal (0)', exact: true }).waitFor();

	await button('Tambah Soal').click();
	await instruction(addDialog).fill('Bacaan versi pertama?');
	await addDialog.getByLabel('Stimulus teks', { exact: true }).fill('学校');
	await addDialog.getByLabel('Pilihan 1', { exact: true }).fill('がっこう');
	await addDialog.getByLabel('Pilihan 2', { exact: true }).fill('がこう');
	await addDialog.getByRole('radio', { name: 'Jawaban benar pilihan 2' }).click();
	const desktop = page.viewportSize();
	await page.setViewportSize({ width: 390, height: 844 });
	await addDialog.screenshot({ path: join(screenshotDir, 'question-dialog-mobile.png') });
	await addDialog.getByRole('button', { name: 'Simpan Soal', exact: true }).evaluate((button) => {
		const dialog = button.closest('[role="dialog"]');
		const buttonBox = button.getBoundingClientRect();
		const dialogBox = dialog.getBoundingClientRect();
		if (
			buttonBox.bottom >= Math.min(dialogBox.bottom, window.innerHeight) ||
			buttonBox.right >= Math.min(dialogBox.right, window.innerWidth)
		)
			throw new Error('Dialog actions must fit inside the mobile dialog');
	});
	await page.setViewportSize(desktop);
	await commitQuestion(addDialog);
	assert.equal(mutations.length, writesBeforeQuestion, 'Dialog only updates the local draft');
	await question.getByText('Bacaan versi pertama?', { exact: true }).waitFor();
	const secondOption = question.getByRole('listitem').filter({ hasText: 'がこう' });
	await secondOption.getByText('Jawaban benar', { exact: true }).waitFor();
	assert.equal(await question.getByRole('textbox').count(), 0);
	const previewBox = await question.boundingBox();
	const addBox = await button('Tambah Soal').boundingBox();
	assert(previewBox && addBox && addBox.y >= previewBox.y + previewBox.height);
	await question.screenshot({ path: join(screenshotDir, 'question-preview.png') });

	await question.getByRole('button', { name: 'Edit soal 1', exact: true }).click();
	await editDialog.getByLabel('Pilihan 2', { exact: true }).fill('Pilihan yang dibatalkan');
	await editDialog.getByRole('radio', { name: 'Jawaban benar pilihan 1' }).click();
	await editDialog.getByRole('button', { name: 'Batal', exact: true }).click();
	await hidden(editDialog);
	await secondOption.getByText('Jawaban benar', { exact: true }).waitFor();
	await tab('Materi').click();
	assert.equal(await lessonHTMLValue(page), html);
	await hidden(setForm);
	await tab('Question Sets').click();
	await question.getByText('Bacaan versi pertama?', { exact: true }).waitFor();
	assert.equal(await title.inputValue(), 'Latihan untuk versi pertama');
	assert.equal(await page.getByRole('combobox', { name: 'Lesson', exact: true }).count(), 0);
	const discard = page.waitForEvent('dialog');
	const close = closeEditor();
	const confirmation = await discard;
	assert.match(confirmation.message(), /belum disimpan/i);
	await confirmation.dismiss();
	await close;
	assert(await question.getByText('Bacaan versi pertama?', { exact: true }).isVisible());
	const before = mutations.length;
	failMutation();
	await button('Simpan Draft').click();
	await visible('Fixture: operasi gagal. Silakan coba lagi.');
	assert(await question.getByText('Bacaan versi pertama?', { exact: true }).isVisible());
	await button('Simpan Draft').click();
	await page.getByRole('heading', { name: 'Edit Question Set', exact: true }).waitFor();
	assert.deepEqual(
		mutations.slice(before).map(({ method, path }) => [method, path]),
		[
			['POST', setEndpoint],
			['POST', setEndpoint]
		]
	);
	assert.equal(mutations.at(-1).payload.kind, 'practice');
	assert.equal(mutations.at(-1).payload.lesson_id, lessons[0].id);
	assert.equal(mutations.at(-1).payload.module_id, null);
	assert.equal(mutations.at(-1).payload.questions[0].options[1].is_correct, true);

	await button('Terbitkan').click();
	await visible(/tidak dapat dipindahkan/i);
	await title.fill('Latihan untuk versi kedua');
	await question.getByRole('button', { name: 'Edit soal 1', exact: true }).click();
	await instruction(editDialog).fill('Bacaan versi kedua?');
	await commitQuestion(editDialog);
	assert(await button(/Terbitkan/).isDisabled());
	await button('Simpan Draft').click();
	await button('Terbitkan Perubahan').click();
	await closeEditor();
	await row('Latihan untuk versi kedua').waitFor();
	assert.equal(await row('Latihan untuk versi kedua').count(), 1);
	assert.equal(await row('Latihan untuk versi pertama').count(), 0);
	await menu('Latihan untuk versi kedua', /Riwayat versi/i);
	await button(/^Lihat(?: v1)?$/i).click();
	await visible('Bacaan versi pertama?');
	assert.equal(await page.getByRole('textbox', { name: 'Instruksi' }).count(), 0);
	assert.equal(await button('Simpan Draft').count(), 0);

	const filteredResponse = page.waitForResponse((response) => {
		const url = new URL(response.url());
		return url.pathname === setEndpoint && url.searchParams.get('search') === set.title;
	});
	await page.goto(`${lessonUrl}?tab=questions&search=${encodeURIComponent(set.title)}&limit=1`);
	const filteredResult = await (await filteredResponse).json();
	assert.deepEqual(
		filteredResult.data?.map(({ id }) => id),
		[set.id],
		JSON.stringify(filteredResult)
	);
	await row(set.title).waitFor();
	assert.equal(await page.getByRole('table').locator('tbody tr').count(), 1);
	await row(set.title).getByRole('button', { name: set.title, exact: true }).click();
	const move = async () => {
		await page
			.getByRole('tabpanel', { name: 'Question Sets', exact: true })
			.getByRole('button', { name: 'Pindahkan', exact: true })
			.click();
		const dialog = page.getByRole('dialog', { name: 'Pindahkan question set', exact: true });
		await dialog.getByRole('combobox', { name: /Lesson tujuan/i }).fill('Baris KA');
		await page.getByRole('option', { name: new RegExp(lessons[1].slug) }).click();
		return dialog;
	};
	let moveDialog = await move();
	const beforeMove = mutations.length;
	await moveDialog.getByRole('button', { name: 'Batal', exact: true }).click();
	await hidden(moveDialog);
	assert.equal(mutations.length, beforeMove);
	moveDialog = await move();
	failMutation();
	await moveDialog.getByRole('button', { name: 'Pindahkan', exact: true }).click();
	await visible('Fixture: operasi gagal. Silakan coba lagi.');
	assert.equal(set.lesson_id, lessons[0].id);
	await moveDialog.getByRole('button', { name: 'Pindahkan', exact: true }).click();
	await hidden(setForm);
	assert.equal(set.lesson_id, lessons[1].id);
	assert(!set.is_published);
	await hidden(row(set.title));
	await page.goto(`${origin}/admin/content/lesson/${lessons[1].id}?tab=questions`);
	await row(set.title).waitFor();
	await row(otherPractice.title).waitFor();

	await page.goto(`${lessonUrl}?tab=questions&status=archived`);
	await row(archivedSet.title).waitFor();
	await menu(archivedSet.title, /Lihat/i);
	const restoreResponse = page.waitForResponse((response) =>
		response.url().endsWith(`${setEndpoint}/${archivedSet.id}/restore`)
	);
	await button('Pulihkan').click();
	assert((await restoreResponse).ok());
	assert.equal(archivedSet.archived_at, null);
	await page.goto(`${lessonUrl}?tab=questions`);
	await row(archivedSet.title).waitFor();
	await menu(archivedSet.title, /Hapus/i);
	await page
		.getByRole('dialog')
		.getByRole('button', { name: 'Hapus Question Set', exact: true })
		.click();
	await hidden(row(archivedSet.title));

	await page.goto(moduleUrl);
	await tab('Ujian Akhir').click();
	await row(exam.title).waitFor();
	assert.equal(await row(otherPractice.title).count(), 0);
	await menu(exam.title, /Hapus/i);
	await page
		.getByRole('dialog')
		.getByRole('button', { name: 'Hapus Question Set', exact: true })
		.click();
	await visible('Question set sudah memiliki riwayat attempt siswa.');
	assert(await row(exam.title).isVisible());
	await button('Buat Ujian Akhir').click();
	await title.fill('Ujian dari editor module');
	await button('Simpan Draft').click();
	await page.getByRole('heading', { name: /Edit Ujian Akhir|Edit Question Set/ }).waitFor();
	assert.equal(mutations.at(-1).payload.kind, 'final_exam');
	assert.equal(mutations.at(-1).payload.module_id, modules[0].id);
	assert.equal(mutations.at(-1).payload.lesson_id, null);
	const viewport = page.viewportSize();
	await page.setViewportSize({ width: 390, height: 844 });
	assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
	await page.screenshot({ path: join(screenshotDir, 'module-exam-editor-mobile.png') });
	await page.setViewportSize(viewport);

	await page.route(
		'**/api/v1/admin/question-sets?*',
		(route) =>
			route.fulfill({
				status: 503,
				json: { error: 'Daftar untuk module belum tersedia.' }
			}),
		{ times: 1 }
	);
	await page.goto(`${origin}/admin/content/module/${modules[1].id}?tab=questions`);
	await visible('Daftar untuk module belum tersedia.');
	await button('Coba lagi').click();
	await visible(/Belum ada ujian akhir/);
	lessons[0].archived_at = '2026-08-01T00:00:00Z';
	try {
		await page.goto(`${lessonUrl}?tab=questions`);
		await row('Latihan untuk versi kedua').waitFor();
		assert(await tab('Latihan pendukung').isDisabled());
		assert.equal(await button('Buat Question Set').count(), 0);
		await menu('Latihan untuk versi kedua', /Lihat/i);
		await visible('Bacaan versi kedua?');
		assert.equal(await button('Simpan Draft').count(), 0);
	} finally {
		delete lessons[0].archived_at;
	}
	console.log(
		'PASS: scoped lesson and module lists, independent drafts, version history, moves and lifecycle, mobile editor.'
	);
}
