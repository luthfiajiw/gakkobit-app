import assert from 'node:assert/strict';

// Uses the same signed-in browser and isolated server as api-proxy.mjs.
export function createLearningPathFixture(course, module, lesson) {
	const activity = {
		id: '77777777-7777-4777-8777-777777777777',
		title: 'Salam sehari-hari',
		description: 'Latihan setelah materi',
		course_id: course.id,
		lesson_id: lesson.id,
		module_id: module.id,
		level: 'N5',
		activity_type: 'kotoba',
		items: [
			{
				id: '88888888-8888-4888-8888-888888888888',
				source_id: '99999999-9999-4999-8999-999999999999',
				source_type: 'vocabulary',
				item_key: '',
				label: 'こんにちは',
				detail: 'Halo',
				completed: false,
				in_srs: false
			}
		]
	};
	const item = activity.items[0];
	const base = `/api/v1/learning-activities/${activity.id}`;
	return (path, method, ok) => {
		const available = lesson.status === 'completed';
		if (path === '/api/v1/learning-path' || path === `/api/v1/courses/${course.id}/learning-path`) {
			const extra = {
				id: activity.id,
				title: activity.title,
				type: activity.activity_type,
				status: available ? (item.completed ? 'completed' : 'available') : 'locked',
				total_items: 1,
				completed_items: Number(item.completed),
				estimated_minutes: 2,
				skipped: false,
				prerequisite: {
					type: 'lesson_completed',
					id: lesson.id,
					title: lesson.title,
					is_completed: available
				}
			};
			const recap = {
				...extra,
				id: 'recap',
				type: 'listening',
				title: 'Simulasi percakapan',
				status: 'locked',
				completed_items: 0,
				prerequisite: {
					type: 'module_completed',
					id: module.id,
					title: module.title,
					is_completed: false
				}
			};
			const summary = {
				total_activities: 2,
				unlocked_activities: Number(available),
				completed_activities: Number(item.completed),
				estimated_minutes: 4,
				completion_percentage: item.completed ? 50 : 0
			};
			ok({
				course_id: course.id,
				courses: [course],
				units: [
					{
						module_id: module.id,
						title: module.title,
						order_index: 1,
						summary,
						activities: [extra, recap]
					}
				],
				summary,
				recommended_activity_id: available && !item.completed ? extra.id : null
			});
		} else if (path === '/api/v1/learning-path/library') {
			ok({
				enforced: true,
				counts: { kotoba: { available: Number(available), studied: Number(item.completed) } }
			});
		} else if (available && (path === base || (method === 'POST' && path === `${base}/start`))) {
			ok(activity);
		} else if (available && method === 'POST' && path === `${base}/study/${item.id}`) {
			item.completed = true;
			ok(activity);
		} else return false;
		return true;
	};
}

export async function testLearningPath(page, origin) {
	const size = page.viewportSize();
	await page.setViewportSize({ width: 360, height: 740 });
	await page.goto(`${origin}/belajar`, { waitUntil: 'networkidle' });
	const step = page.getByRole('button', { name: /Kotoba: Salam sehari-hari/ });
	await step.waitFor();
	assert.equal(await step.getAttribute('aria-current'), 'step');
	assert.equal(await page.locator('ol button').count(), 2);
	const shell = step.locator('.disc-shell');
	const { haloColor, discColor, early, late } = await shell.evaluate(async (el) => {
		const { animationName } = getComputedStyle(el, '::before');
		const ripple = el
			.getAnimations({ subtree: true })
			.find((animation) => animation.animationName === animationName);
		if (!ripple) throw new Error(`Recommended activity is missing its ripple (${animationName})`);
		const sample = (time) => {
			ripple.currentTime = time;
			const style = getComputedStyle(el, '::before');
			return { scale: new DOMMatrixReadOnly(style.transform).a, opacity: Number(style.opacity) };
		};
		ripple.pause();
		await ripple.ready;
		const early = sample(100);
		const late = sample(500);
		const haloColor = getComputedStyle(el, '::before').backgroundColor;
		const discColor = getComputedStyle(el.querySelector('.disc')).backgroundColor;
		ripple.play();
		return { haloColor, discColor, early, late };
	});
	assert.equal(haloColor, discColor);
	assert(late.scale > early.scale, 'Ripple expands');
	assert(late.opacity < early.opacity, 'Ripple fades');
	const lockedStep = page.getByRole('button', { name: /Choukai: Simulasi percakapan/ });
	assert.equal(
		await lockedStep
			.locator('.disc-shell')
			.evaluate((el) => getComputedStyle(el, '::before').content),
		'none'
	);
	await lockedStep.click();
	const locked = page.getByRole('dialog');
	assert.match(await locked.innerText(), /Selesaikan modul Fixture Module/);
	await locked.getByRole('button', { name: 'Tutup' }).click();
	for (const width of [360, 390, 768, 1024, 1440, 360]) {
		await page.setViewportSize({ width, height: 740 });
		assert.equal(
			await page.evaluate(() => document.body.scrollWidth <= innerWidth),
			true,
			`overflow at ${width}px`
		);
	}
	await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
	const reduced = await shell.evaluate((el) => {
		const style = getComputedStyle(el, '::before');
		return {
			animationName: style.animationName,
			haloColor: style.backgroundColor,
			discColor: getComputedStyle(el.querySelector('.disc')).backgroundColor,
			opacity: Number(style.opacity)
		};
	});
	assert.equal(reduced.animationName, 'none');
	assert.equal(reduced.haloColor, reduced.discColor);
	assert(reduced.opacity > 0, 'Reduced motion retains the static halo');
	await step.press('Enter');
	await page.getByRole('dialog').getByRole('button', { name: 'Mulai latihan' }).click();
	await page.getByRole('button', { name: /Ketuk untuk melihat arti/ }).click();
	await page.getByRole('button', { name: 'Sudah dipelajari' }).click();
	await page.getByRole('heading', { name: /Latihan selesai/ }).waitFor();
	await page.getByRole('link', { name: 'Lanjutkan belajar' }).click();
	const completedStep = page.getByRole('button', { name: /Salam sehari-hari, selesai/ });
	assert.equal(
		await completedStep
			.locator('.disc-shell')
			.evaluate((el) => getComputedStyle(el, '::before').content),
		'none'
	);
	await page.setViewportSize(size);
	await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
	await page.getByRole('link', { name: 'Latihan Saya' }).click();
	await page.getByRole('heading', { name: 'Latihan Saya' }).waitFor();
	await page.getByText('1 tersedia · 1 dipelajari').waitFor();
}

export function createAdminPracticeFixture(course, module) {
	const root = `/api/v1/admin/modules/${module.id}/activities`;
	const item = {
		source_id: '99999999-9999-4999-8999-999999999999',
		source_type: 'vocabulary',
		item_key: '',
		label: 'こんにちは',
		detail: 'Halo',
		package_id: 'topic',
		package_title: 'Salam',
		mapped: false
	};
	let rows = [];
	return {
		get rows() {
			return rows;
		},
		async handle(request, response, url) {
			let data;
			switch (url.pathname) {
				case root:
					if (request.method === 'PUT') {
						let body = '';
						for await (const chunk of request) body += chunk;
						rows = JSON.parse(body).map((row) => ({ ...row, id: 'fixture-activity' }));
					}
					data = rows;
					break;
				case `${root}/search`:
					data = { total: 1, unmapped: 1, items: [item] };
					break;
				case '/api/v1/admin/learning-content/coverage':
					data = {
						courses: [{ id: course.id, title: course.title }],
						inventory: [
							{
								level: 'N5',
								activity_type: 'kotoba',
								total: 1,
								unmapped: Number(!rows.length),
								reused: 0
							}
						],
						targets: [
							{
								id: module.id,
								kind: 'module',
								level: 'N5',
								course: course.title,
								title: module.title,
								items: rows.length,
								missing: 0,
								drafts: 0
							}
						]
					};
					break;
				default:
					return false;
			}
			response.writeHead(200, { 'Content-Type': 'application/json' });
			response.end(JSON.stringify({ success: true, data }));
			return true;
		}
	};
}

export async function testAdminPractice(page, origin, module, fixture) {
	await page.goto(`${origin}/admin/content/module/${module.id}`, { waitUntil: 'networkidle' });
	await page.getByRole('tab', { name: 'Latihan pendukung', exact: true }).click();
	const editor = page.getByRole('region', { name: 'Latihan pendukung' });
	await editor.getByText('Belum ada latihan pendukung').waitFor();
	assert.equal(await editor.getAttribute('data-slot'), 'card');
	await editor
		.locator('[data-slot="card-header"]')
		.getByRole('heading', { name: 'Latihan pendukung' })
		.waitFor();
	const viewport = page.viewportSize();
	await page.setViewportSize({ width: 390, height: 844 });
	await editor.getByRole('button', { name: /Tambah latihan/ }).click();
	assert.equal(await editor.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true);
	await editor.getByLabel('Judul latihan').fill('Sapaan perkenalan');
	await editor.getByLabel(/Durasi \(menit\)/).fill('0');
	await editor.getByRole('button', { name: /Gunakan satu paket/ }).click();
	await editor.getByRole('button', { name: 'Gunakan paket Salam' }).click();
	await editor.getByText('1 item dipilih').waitFor();
	await editor.getByLabel(/Terbitkan saat disimpan/).check();
	await editor.getByRole('button', { name: 'Simpan dan terbitkan' }).click();
	await page.getByText('Latihan diterbitkan.').waitFor();
	assert.equal(fixture.rows[0].package_id, 'topic');
	assert.equal(fixture.rows[0].estimated_minutes, 0);
	assert.equal(fixture.rows[0].is_published, true);
	await page.setViewportSize(viewport);
	await editor.getByRole('button', { name: /Lihat pemetaan kurikulum/ }).click();
	await page.getByRole('heading', { name: 'Pemetaan materi' }).waitFor();
	const kindFilter = page.getByRole('combobox', { name: 'Jenis latihan' });
	await kindFilter.click();
	await page.getByRole('option', { name: 'Kotoba', exact: true }).click();
	await page.waitForURL((url) => url.searchParams.get('kind') === 'kotoba');
	await kindFilter.click();
	await page.getByRole('option', { name: 'Semua jenis latihan' }).click();
	await page.waitForURL((url) => url.searchParams.get('kind') === '');
	await page.getByRole('button', { name: new RegExp(`Modul: ${module.title}`) }).click();
	await page.waitForURL((url) => url.searchParams.get('tab') === 'activities');
	await editor.getByText(/Kotoba · 1 item · 0 menit/).waitFor();
	await editor.getByRole('button', { name: 'Edit Sapaan perkenalan' }).click();
	await editor.getByLabel('Judul latihan').fill('Perubahan yang dibatalkan');
	await editor.getByRole('button', { name: 'Batal' }).click();
	await editor.getByRole('button', { name: 'Edit Sapaan perkenalan' }).waitFor();
	assert.equal(fixture.rows[0].title, 'Sapaan perkenalan');
}
