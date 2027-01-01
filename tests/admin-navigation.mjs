// Browser regression test with an isolated API fixture; never connects to the real database.
import assert from 'node:assert/strict';
import { createCipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { testCourseReorder } from './admin-course-reorder.mjs';
import { createAdminPracticeFixture, testAdminPractice } from './learning-path.mjs';
import {
	closeLessonEditor,
	lessonHTMLValue,
	openLessonEditor,
	testLessonEditor,
	waitForLessonHTML
} from './admin-lesson-editor.mjs';
import { createKanaTemplateFixture, testKanaTemplates } from './admin-kana-templates.mjs';
import { testKotoba, createKotobaFixture } from './admin-kotoba.mjs';
import { createAIFixture, testAIGeneration } from './admin-ai-generation.mjs';
import { testQuestionSets } from './admin-question-sets.mjs';

const course = {
	id: '11111111-1111-4111-8111-111111111111',
	level_id: '55555555-5555-4555-8555-555555555555',
	level_code: 'N5',
	title: 'Japanese Starter',
	slug: 'n5-dasar',
	description: 'Bangun fondasi bahasa Jepang melalui huruf, kosakata, dan tata bahasa.',
	is_published: true,
	module_count: 3,
	lesson_count: 2
};
const modules = [
	{
		id: '22222222-2222-4222-8222-222222222222',
		course_id: course.id,
		title: 'Hiragana',
		slug: 'hiragana',
		is_published: true,
		is_entry: true,
		module_prerequisites: [],
		order_index: 0
	},
	{
		id: '66666666-6666-4666-8666-666666666666',
		course_id: course.id,
		title: 'Katakana',
		slug: 'katakana',
		is_published: false,
		is_entry: false,
		module_prerequisites: [],
		order_index: 1
	},
	{
		id: '88888888-8888-4888-8888-888888888888',
		course_id: course.id,
		title: 'Kanji',
		slug: 'kanji',
		is_published: false,
		is_entry: false,
		module_prerequisites: [],
		order_index: 2
	}
];
const lessons = ['Baris A (あ)', 'Baris KA (か)'].map((title, index) => ({
	id: `33333333-3333-4333-8333-33333333333${index}`,
	module_id: modules[0].id,
	title,
	slug: `baris-${index}`,
	is_published: true,
	is_entry: index === 0,
	lesson_prerequisites: index === 0 ? [] : ['33333333-3333-4333-8333-333333333330'],
	order_index: index,
	content: {
		content: index === 0 ? '<p>Belajar hiragana.</p>' : '<p>\r\n  Belajar hiragana.\r\n</p>',
		tips: ''
	}
}));
const adminPractice = createAdminPracticeFixture(course, modules[0]);
const set = {
	id: '44444444-4444-4444-8444-444444444444',
	lineage_id: '44444444-4444-4444-8444-444444444444',
	title: 'Membaca Hiragana',
	kind: 'practice',
	skill: 'reading',
	lesson_id: lessons[0].id,
	module_id: null,
	passing_score: 80,
	version: 1,
	is_published: false,
	questions: []
};
const otherPractice = {
	...set,
	id: '52345678-1234-4234-8234-123456789001',
	lineage_id: '52345678-1234-4234-8234-123456789001',
	title: 'Latihan lesson lain',
	lesson_id: lessons[1].id
};
const exam = {
	...set,
	id: '52345678-1234-4234-8234-123456789002',
	lineage_id: '52345678-1234-4234-8234-123456789002',
	title: 'Ujian Membaca Hiragana',
	kind: 'final_exam',
	module_id: modules[0].id,
	lesson_id: null,
	is_published: true,
	has_attempts: true
};
const archivedSet = {
	...set,
	id: '52345678-1234-4234-8234-123456789003',
	lineage_id: '52345678-1234-4234-8234-123456789003',
	title: 'Latihan arsip',
	archived_at: '2026-08-01T00:00:00Z'
};
const secret = randomBytes(32).toString('hex');
const port = Number(process.env.ADMIN_SMOKE_PORT ?? 4179);
const apiPort = port + 1;
const origin = `http://127.0.0.1:${port}`;
const screenshotDir = join(tmpdir(), 'nnh-admin-smoke');
let backendRequests = [];
const allBackendRequests = [];
const mutations = [];
const transportViolations = [];
const managedUser = {
	id: '77777777-7777-4777-8777-777777777777',
	email: 'student@example.test',
	display_name: 'Haru Member',
	role: 'User'
};
const usersList = [managedUser];
const fixtureLevel = {
	id: course.level_id,
	code: 'N5',
	name: 'N5',
	description: 'Pemula Dasar',
	order_index: 0,
	price: 0,
	points: ['Modul Hiragana lengkap']
};
const levelsList = [fixtureLevel];
const drafts = new Map();
let mutationGate = null;
let failNextMutation = false;
const kanaFixture = createKanaTemplateFixture();
const kotobaFixture = createKotobaFixture(mutations);
const aiFixture = createAIFixture();
const questionSets = [set, otherPractice, exam, archivedSet];
const contentCollections = { courses: [course], modules, lessons, 'question-sets': questionSets };
const isHistorical = (set) =>
	questionSets.some((next) => next.lineage_id === set.lineage_id && next.version > set.version);
function paginate(items, url) {
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const limit = Math.max(1, Number(url.searchParams.get('limit')) || 10);
	const total = items.length;
	const total_pages = Math.ceil(total / limit) || 1;
	const data = items.slice((page - 1) * limit, page * limit);
	return {
		data,
		meta: { page, limit, total, total_pages }
	};
}
const api = createServer(async (request, response) => {
	const url = new URL(request.url, `http://127.0.0.1:${apiPort}`);
	if (url.pathname.startsWith('/storage/')) {
		await kotobaFixture.handle(request, response, url);
		return;
	}
	const publicLevels = request.method === 'GET' && url.pathname === '/api/v1/levels';
	if (publicLevels && request.headers.authorization)
		transportViolations.push('Bearer reached the public levels endpoint');
	else if (!publicLevels && request.headers.authorization !== 'Bearer fixture')
		transportViolations.push(`Missing admin bearer for ${url.pathname}`);
	if (request.headers.cookie) transportViolations.push('App cookie reached upstream');
	backendRequests.push(url.pathname + url.search);
	allBackendRequests.push(url.pathname + url.search);
	if (
		process.argv.includes('--learning-path-only') &&
		(await adminPractice.handle(request, response, url))
	)
		return;
	await new Promise((resolve) => setTimeout(resolve, 150));
	if (await aiFixture(request, response, url)) return;
	if (/^\/api\/v1\/(admin\/)?kotoba\//.test(url.pathname)) {
		await kotobaFixture.handle(request, response, url);
		return;
	}
	if (url.pathname.startsWith('/api/v1/admin/templates')) {
		await kanaFixture.handle(request, response, url);
		return;
	}
	const contentRoute = url.pathname.match(
		/^\/api\/v1\/admin\/(courses|modules|lessons|question-sets)(?:\/([^/]+)(?:\/(publish|restore))?)?$/
	);
	const collection = contentRoute && contentCollections[contentRoute[1]];
	const resource = collection?.find((item) => item.id === contentRoute[2]);
	const questionSetRoute = contentRoute?.[1] === 'question-sets';
	const preview = request.method === 'POST' && url.pathname === '/api/v1/admin/lessons/preview';
	const reorder =
		request.method === 'POST' &&
		url.pathname.match(/^\/api\/v1\/admin\/(modules|lessons)\/reorder$/);
	const roleChange =
		request.method === 'PATCH' && url.pathname === `/api/v1/admin/users/${managedUser.id}/role`;
	const userDelete =
		request.method === 'DELETE' && url.pathname.match(/^\/api\/v1\/admin\/users\/([^/]+)$/);
	const levelPriceChange =
		request.method === 'PATCH' && url.pathname === `/api/v1/admin/levels/${fixtureLevel.id}`;
	const levelDelete =
		request.method === 'DELETE' && url.pathname.match(/^\/api\/v1\/admin\/levels\/([^/]+)$/);
	if (request.method !== 'GET') {
		let body = '';
		for await (const chunk of request) body += chunk;
		const payload = body ? JSON.parse(body) : null;
		const contentMutation =
			contentRoute &&
			((request.method === 'POST' && !contentRoute[2]) ||
				(resource &&
					((request.method === 'POST' && contentRoute[3]) ||
						(!contentRoute[3] && ['PATCH', 'DELETE'].includes(request.method)))));
		if (
			!preview &&
			!reorder &&
			!roleChange &&
			!userDelete &&
			!levelPriceChange &&
			!levelDelete &&
			!contentMutation
		) {
			response.writeHead(404, { 'Content-Type': 'application/json' });
			response.end(JSON.stringify({ error: 'Fixture: endpoint tidak ditemukan.' }));
			return;
		}
		// Preview is read-only: it must not consume save failures or mutation gates.
		if (preview) {
			response.writeHead(200, { 'Content-Type': 'application/json' });
			response.end(JSON.stringify({ data: payload.content }));
			return;
		}
		if (mutationGate) await mutationGate;
		mutations.push({ path: url.pathname, method: request.method, payload });
		if (failNextMutation) {
			failNextMutation = false;
			response.writeHead(500, { 'Content-Type': 'application/json' });
			response.end(JSON.stringify({ error: 'Fixture: operasi gagal. Silakan coba lagi.' }));
			return;
		}
		let result = { success: true };
		if (reorder) {
			const parentField = reorder[1] === 'modules' ? 'course_id' : 'module_id';
			const siblings = (reorder[1] === 'modules' ? modules : lessons).filter(
				(item) => item[parentField] === payload.parent_id
			);
			assert.deepEqual(new Set(payload.ordered_ids), new Set(siblings.map((item) => item.id)));
			for (const item of siblings) {
				item.order_index = payload.ordered_ids.indexOf(item.id);
				const draft = drafts.get(item.id);
				if (draft?.[parentField] === payload.parent_id) draft.order_index = item.order_index;
			}
		} else if (roleChange) managedUser.role = payload.role;
		else if (userDelete) {
			const idx = usersList.findIndex((u) => u.id === decodeURIComponent(userDelete[1]));
			if (idx === -1) {
				response.writeHead(404, { 'Content-Type': 'application/json' });
				response.end(JSON.stringify({ error: 'Pengguna tidak ditemukan.' }));
				return;
			}
			usersList.splice(idx, 1);
			response.writeHead(204);
			response.end();
			return;
		} else if (levelPriceChange) {
			if (payload.price !== undefined) fixtureLevel.price = payload.price;
			if (payload.points !== undefined) fixtureLevel.points = payload.points;
			if (payload.name !== undefined) fixtureLevel.name = payload.name;
			if (payload.code !== undefined) fixtureLevel.code = payload.code;
			if (payload.description !== undefined) fixtureLevel.description = payload.description;
			if (payload.order_index !== undefined) fixtureLevel.order_index = payload.order_index;
			result = { success: true, data: fixtureLevel };
		} else if (levelDelete) {
			const idx = levelsList.findIndex((l) => l.id === decodeURIComponent(levelDelete[1]));
			if (idx === -1) {
				response.writeHead(404, { 'Content-Type': 'application/json' });
				response.end(JSON.stringify({ error: 'Level tidak ditemukan.' }));
				return;
			}
			levelsList.splice(idx, 1);
			response.writeHead(204);
			response.end();
			return;
		} else if (questionSetRoute) {
			const action = contentRoute[3];
			const { method } = request;
			if (action === 'publish') {
				const saved = drafts.get(resource.id);
				if (resource.is_published && saved) {
					resource.is_published = false;
					result.id = randomUUID();
					questionSets.push({
						...resource,
						...saved,
						id: result.id,
						version: resource.version + 1,
						is_published: true,
						has_attempts: false
					});
				} else {
					Object.assign(resource, saved, { is_published: true });
					result.id = resource.id;
				}
				drafts.delete(resource.id);
			} else if (action === 'restore') {
				resource.archived_at = null;
			} else if (method === 'DELETE') {
				if (questionSets.some((s) => s.lineage_id === resource.lineage_id && s.has_attempts)) {
					response.writeHead(409, { 'Content-Type': 'application/json' });
					response.end(
						JSON.stringify({ error: 'Question set sudah memiliki riwayat attempt siswa.' })
					);
					return;
				}
				questionSets.splice(questionSets.indexOf(resource), 1);
				drafts.delete(resource.id);
			} else if (method === 'PATCH') {
				if (!resource.is_published) {
					resource.lesson_id = payload.lesson_id;
					resource.module_id = payload.module_id;
				}
				drafts.set(resource.id, payload);
			} else {
				result.id = randomUUID();
				questionSets.push({
					...payload,
					id: result.id,
					lineage_id: result.id,
					version: 1,
					is_published: false,
					questions: []
				});
				drafts.set(result.id, payload);
			}
		} else if (contentRoute[3] === 'publish') {
			Object.assign(resource, drafts.get(resource.id) ?? {}, { is_published: true });
			drafts.delete(resource.id);
			result.id = resource.id;
		} else if (contentRoute[3] === 'restore') {
			resource.archived_at = null;
			resource.is_published = false;
		} else if (request.method === 'DELETE') resource.archived_at = new Date().toISOString();
		else if (request.method === 'PATCH') {
			if (resource.is_published) drafts.set(resource.id, payload);
			else Object.assign(resource, payload);
		} else if (request.method === 'POST') result.id = course.id;
		response.writeHead(200, { 'Content-Type': 'application/json' });
		response.end(JSON.stringify(result));
		return;
	}
	let data;
	let meta;
	if (url.pathname === '/api/v1/admin/me') data = { role: 'Admin' };
	else if (url.pathname === '/api/v1/admin/users') {
		let users = [...usersList];
		const role = url.searchParams.get('role');
		if (role && role !== 'all') {
			users = users.filter((u) => u.role?.toLowerCase() === role.toLowerCase());
		}
		const search = url.searchParams.get('search');
		if (search) {
			const q = search.toLowerCase();
			users = users.filter(
				(u) => u.display_name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)
			);
		}
		const paginated = paginate(users, url);
		data = paginated.data;
		meta = paginated.meta;
	} else if (url.pathname === '/api/v1/admin/catalog')
		data = {
			courses: [course],
			modules: [...modules].sort((a, b) => a.order_index - b.order_index),
			lessons: [...lessons]
				.sort((a, b) => a.order_index - b.order_index)
				.map((lesson) => {
					const summary = { ...lesson };
					delete summary.content;
					return summary;
				}),
			question_sets: questionSets
		};
	else if (url.pathname === '/api/v1/admin/levels') {
		let levels = [...levelsList];
		const priceType = url.searchParams.get('price_type');
		if (priceType && priceType !== 'all') {
			if (priceType === 'free') levels = levels.filter((l) => l.price === 0);
			else if (priceType === 'paid') levels = levels.filter((l) => l.price > 0);
		}
		const search = url.searchParams.get('search');
		if (search) {
			const q = search.toLowerCase();
			levels = levels.filter(
				(l) => l.name?.toLowerCase().includes(q) || l.code?.toLowerCase().includes(q)
			);
		}
		const paginated = paginate(levels, url);
		data = paginated.data;
		meta = paginated.meta;
	} else if (url.pathname === `/api/v1/admin/levels/${fixtureLevel.id}`) data = fixtureLevel;
	else if (contentRoute && !contentRoute[3]) {
		if (contentRoute[2]) {
			data =
				questionSetRoute && resource
					? { ...resource, is_historical: isHistorical(resource) }
					: resource;
		} else {
			let items = collection ? [...collection] : [];
			if (contentRoute[1] === 'courses') {
				const level = url.searchParams.get('level');
				if (level && level !== 'all') {
					items = items.filter(
						(c) => c.level_id === level || c.level_code?.toLowerCase() === level.toLowerCase()
					);
				}
				const status = url.searchParams.get('status');
				if (status && status !== 'all') {
					if (status === 'published') items = items.filter((c) => c.is_published && !c.archived_at);
					else if (status === 'draft')
						items = items.filter((c) => !c.is_published && !c.archived_at);
					else if (status === 'archived') items = items.filter((c) => Boolean(c.archived_at));
				}
				const search = url.searchParams.get('search');
				if (search) {
					const q = search.toLowerCase();
					items = items.filter(
						(c) => c.title?.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q)
					);
				}
			} else if (questionSetRoute) {
				const lessonId = url.searchParams.get('lesson_id');
				const moduleId = url.searchParams.get('module_id');
				const lineage = url.searchParams.get('lineage_id');
				if (lessonId) items = items.filter((q) => q.lesson_id === lessonId);
				if (moduleId) items = items.filter((q) => q.module_id === moduleId);
				if (lineage) {
					items = items
						.filter((q) => q.lineage_id === lineage && isHistorical(q))
						.sort((a, b) => b.version - a.version);
				} else if (lessonId || moduleId) {
					items = items
						.filter((q) => !isHistorical(q))
						.map((q) => {
							const draft = drafts.get(q.id);
							const effective =
								!q.is_published && draft
									? {
											title: draft.title,
											skill: draft.skill,
											order_index: draft.order_index
										}
									: {};
							return { ...q, ...effective, has_draft: Boolean(draft) };
						})
						.sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
				}
				const kind = url.searchParams.get('kind');
				if (kind && kind !== 'all') {
					items = items.filter((q) => q.kind === kind);
				}
				const skill = url.searchParams.get('skill');
				if (skill && skill !== 'all') {
					items = items.filter((q) => q.skill === skill);
				}
				const status = url.searchParams.get('status');
				if (status && status !== 'all') {
					if (status === 'published') items = items.filter((q) => q.is_published && !q.archived_at);
					else if (status === 'draft')
						items = items.filter((q) => !q.is_published && !q.archived_at);
					else if (status === 'archived') items = items.filter((q) => Boolean(q.archived_at));
				}
				const search = url.searchParams.get('search');
				if (search) {
					const query = search.toLowerCase();
					items = items.filter((set) => set.title?.toLowerCase().includes(query));
				}
			} else {
				const search = url.searchParams.get('search')?.toLowerCase();
				if (search) {
					items = items.filter(({ title, slug }) =>
						`${title} ${slug}`.toLowerCase().includes(search)
					);
				}
			}
			const paginated = paginate(items, url);
			data = paginated.data;
			meta = paginated.meta;
		}
	}
	response.writeHead(data ? 200 : 404, { 'Content-Type': 'application/json' });
	response.end(
		JSON.stringify({
			success: Boolean(data),
			data,
			meta:
				meta ??
				(Array.isArray(data)
					? { page: 1, limit: 10, total: data.length, total_pages: 1 }
					: undefined),
			draft: drafts.get(data?.id) ?? null
		})
	);
});
await new Promise((resolve, reject) => {
	api.once('error', reject);
	api.listen(apiPort, '127.0.0.1', resolve);
});
// Verify that the fixture cannot make legacy or unrelated routes look successful.
for (const [method, path] of [
	['GET', '/api/v1/admin/content/course'],
	['DELETE', `/api/v1/admin/content/course/${course.id}`],
	['POST', `/api/v1/admin/content/lesson/${lessons[0].id}/publish`],
	['POST', '/api/v1/admin/content/module/reorder'],
	['POST', '/api/v1/admin/lesson-content/preview'],
	['POST', '/api/v1/admin/courses/reorder'],
	['GET', `/api/v1/admin/unknown/${course.id}`],
	['POST', `/api/v1/admin/courses/${course.id}/unknown`],
	['GET', `/api/v1/admin/modules/${course.id}`],
	['GET', `/api/v1/admin/courses/${course.id}/publish`]
]) {
	const response = await fetch(`http://127.0.0.1:${apiPort}${path}`, {
		method,
		headers: { Authorization: 'Bearer fixture' }
	});
	assert.equal(response.status, 404, `Fixture must reject ${method} ${path}`);
	await response.arrayBuffer();
}
assert.equal(mutations.length, 0, 'Rejected routes must not mutate fixture content');
backendRequests = [];
allBackendRequests.length = 0;
const vite = spawn(
	process.execPath,
	[
		'node_modules/vite/bin/vite.js',
		...(process.env.ADMIN_SMOKE_PREVIEW ? ['preview'] : []),
		'--host',
		'127.0.0.1',
		'--port',
		String(port),
		'--strictPort'
	],
	{
		cwd: process.cwd(),
		windowsHide: true,
		env: {
			...process.env,
			AUTH_SECRET: secret,
			API_BASE_URL: `http://127.0.0.1:${apiPort}/api`,
			ADMIN_SMOKE_CACHE_DIR: join(tmpdir(), `nnh-admin-vite-${port}`)
		},
		stdio: ['ignore', 'pipe', 'pipe']
	}
);
let serverLog = '';
vite.stdout.on('data', (chunk) => {
	serverLog = (serverLog + chunk).slice(-12000);
	if (process.env.ADMIN_SMOKE_DEBUG) process.stdout.write(chunk);
});
vite.stderr.on('data', (chunk) => {
	serverLog = (serverLog + chunk).slice(-12000);
	if (process.env.ADMIN_SMOKE_DEBUG) process.stderr.write(chunk);
});
let browser;
let page;
const errors = [];
async function clickAdminNavigation(name) {
	const target = page.getByRole('button', { name, exact: true });
	if (!(await target.isVisible()))
		await page.getByRole('button', { name: 'Toggle Sidebar', exact: true }).click();
	await target.click();
}
async function submitContentWithLoading(action) {
	const saveButton = page.getByRole('button', { name: 'Simpan Draft', exact: true });
	const publishButton = page.locator('form[action="?/publish"] button[type="submit"]');
	const activeButton = action === 'save' ? saveButton : publishButton;
	const countBefore = mutations.length;
	let release;
	mutationGate = new Promise((resolve) => {
		release = resolve;
	});
	try {
		await activeButton.click();
		await page
			.locator(
				action === 'save'
					? 'button[aria-busy="true"]'
					: `form[action="?/${action}"] button[aria-busy="true"]`
			)
			.waitFor();
		assert(await saveButton.isDisabled(), 'Save must be disabled during submission');
		assert(await publishButton.isDisabled(), 'Publish must be disabled during submission');
		assert.equal(
			await activeButton.locator('svg.animate-spin').count(),
			1,
			'Active button shows the shared loader'
		);
		// Even programmatic submissions cannot send a second request while one is pending.
		await page.locator(`form[action="?/${action}"]`).evaluate((form) => form.requestSubmit());
	} finally {
		release();
		mutationGate = null;
	}
	await page.waitForFunction(() => {
		const save =
			document.querySelector('button[form="course-content-form"]') ||
			document.querySelector('form[action="?/save"] button[type="submit"]');
		const publish = document.querySelector('form[action="?/publish"] button[type="submit"]');
		return (
			save &&
			publish &&
			!save.disabled &&
			!publish.disabled &&
			!document.querySelector('button[aria-busy="true"]')
		);
	});
	assert.equal(mutations.length, countBefore + 1, 'Only one mutation is sent');
}
smoke: try {
	let ready = false;
	const startupDeadline = Date.now() + 180000;
	while (Date.now() < startupDeadline) {
		if (vite.exitCode !== null) throw new Error(`Vite exited: ${serverLog}`);
		try {
			await fetch(`${origin}/signin`, { signal: AbortSignal.timeout(30000) });
			ready = true;
			break;
		} catch (error) {
			if (process.env.ADMIN_SMOKE_DEBUG)
				console.error('Startup:', error.message, error.cause?.code);
			await new Promise((resolve) => setTimeout(resolve, 500));
		}
	}
	assert(ready, 'Vite must start');
	browser = await chromium.launch({
		headless: true,
		...(process.env.ADMIN_SMOKE_CHANNEL ? { channel: process.env.ADMIN_SMOKE_CHANNEL } : {})
	});
	const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
	const iv = randomBytes(12);
	const cipher = createCipheriv('aes-256-gcm', createHash('sha256').update(secret).digest(), iv);
	const expiry = new Date(Date.now() + 3600000).toISOString();
	const state = {
		version: 1,
		user: {
			id: 'admin-fixture',
			email: 'admin@example.test',
			display_name: 'Admin',
			role: 'Admin'
		},
		session: {
			id: 'fixture',
			accessToken: 'fixture',
			refreshToken: 'fixture',
			accessTokenExpiresAt: expiry,
			refreshTokenExpiresAt: expiry
		}
	};
	const encrypted = Buffer.concat([cipher.update(JSON.stringify(state)), cipher.final()]);
	await context.addCookies([
		{
			name: 'nnh.auth',
			value: Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url'),
			url: origin
		}
	]);
	page = await context.newPage();
	page.setDefaultTimeout(Number(process.env.ADMIN_SMOKE_STEP_TIMEOUT ?? 60000));
	page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
	page.on('request', (request) => {
		const url = new URL(request.url());
		if (url.port === String(apiPort) && url.pathname.startsWith('/api/'))
			transportViolations.push('Browser bypassed proxy');
		if (
			url.origin === origin &&
			url.pathname.startsWith('/api/') &&
			request.headers().authorization
		)
			transportViolations.push('Browser supplied bearer');
	});
	const initialResponse = await page.goto(`${origin}/admin/courses`, {
		waitUntil: 'networkidle',
		timeout: 120000
	});
	assert.equal(
		initialResponse.status(),
		200,
		`Admin list must load; upstream requests: ${backendRequests.join(', ')}`
	);
	await page.getByText(course.title).waitFor();
	if (process.argv.includes('--learning-path-only')) {
		await testAdminPractice(page, origin, modules[0], adminPractice);
		assert.deepEqual(errors, []);
		assert.deepEqual(transportViolations, []);
		console.log('PASS: module activity editor, package snapshot, publish and curriculum coverage.');
		break smoke;
	}
	await mkdir(screenshotDir, { recursive: true });
	const runKanaTemplates = () =>
		testKanaTemplates({
			page,
			origin,
			screenshotDir,
			fixture: kanaFixture,
			navigate: clickAdminNavigation,
			lessonID: lessons[0].id
		});
	if (process.argv.includes('--kana-only')) {
		await runKanaTemplates();
		assert.deepEqual(errors, []);
		assert.deepEqual(transportViolations, []);
		break smoke;
	}
	const runQuestionSets = () =>
		testQuestionSets({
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
			failMutation: () => {
				failNextMutation = true;
			}
		});
	if (process.argv.includes('--question-sets-only')) {
		await runQuestionSets();
		assert.deepEqual(errors, []);
		assert.deepEqual(transportViolations, []);
		break smoke;
	}
	const courseRequests = backendRequests;
	backendRequests = [];
	const mutationsBeforeAI = mutations.length;
	await testAIGeneration(page, origin, lessons[0], modules[0]);
	assert.equal(
		mutations.length,
		mutationsBeforeAI,
		'Using AI results must not save or publish content'
	);
	assert.deepEqual(errors, [], 'AI editor flows must not produce browser errors');
	assert.deepEqual(transportViolations, [], 'AI requests must use the authenticated server proxy');
	if (process.argv.includes('--ai-only')) break smoke;
	backendRequests = courseRequests;
	await testKotoba({
		page,
		origin,
		navigate: clickAdminNavigation,
		screenshotDir,
		fixture: kotobaFixture
	});
	assert.deepEqual(errors, [], 'Kotoba must not produce browser errors');
	await clickAdminNavigation('Kursus & Materi');
	await page.getByText(course.title).waitFor();
	assert.equal(await page.title(), 'Kursus & Materi | Admin - Gakkobit');
	assert.equal(
		await page.locator('a[href]').count(),
		0,
		'Admin must use clickable buttons for navigation'
	);
	await page
		.getByRole('combobox', { name: /Filter status/i })
		.or(page.getByLabel('Filter status'))
		.first()
		.click();
	await page.getByRole('option', { name: 'Draft', exact: true }).click();
	await page.getByText('Tidak ada kursus yang ditemukan.', { exact: true }).waitFor();
	assert(await page.getByRole('heading', { name: 'Kursus & Materi' }).isVisible());
	await page
		.getByRole('combobox', { name: /Filter status/i })
		.or(page.getByLabel('Filter status'))
		.first()
		.click();
	await page.getByRole('option', { name: 'Semua status', exact: true }).click();
	await page.getByText(course.title).waitFor();
	const searchInput = page.getByPlaceholder('Cari kursus...');
	await searchInput.fill('NonexistentCourseXYZ');
	await page.getByText('Tidak ada kursus yang ditemukan.', { exact: true }).waitFor();
	await searchInput.fill('');
	await page.getByText(course.title).waitFor();
	await page.getByRole('button', { name: `Aksi kursus ${course.title}`, exact: true }).click();
	await page.getByRole('menuitem', { name: `Edit kursus ${course.title}`, exact: true }).click();
	await page.getByRole('heading', { name: 'Edit Kursus', exact: true }).waitFor();
	assert.equal(await page.getByLabel('Judul', { exact: true }).inputValue(), course.title);
	await clickAdminNavigation('Kursus & Materi');
	await page.getByText(course.title).waitFor();
	await page.evaluate(() => {
		window.__adminNavigationMarker = 'hydrated';
	});
	assert.equal(
		await page.getByText('Baris A (あ)', { exact: true }).count(),
		0,
		'Course list must not contain lesson details'
	);
	assert(
		!backendRequests.some((path) => path.includes('/catalog')),
		'Course list must not download the entire catalog'
	);
	await mkdir(screenshotDir, { recursive: true });
	await page.screenshot({ path: join(screenshotDir, 'courses.png'), fullPage: true });
	await page.getByRole('button', { name: `Aksi kursus ${course.title}`, exact: true }).click();
	await page.getByRole('menuitem', { name: `Lihat materi ${course.title}`, exact: true }).click();
	await page.waitForURL(`**/admin/courses/${course.id}`);
	await page.getByText('Baris A (あ)', { exact: true }).waitFor();
	assert.equal(await page.title(), `${course.title} | Admin - Gakkobit`);
	assert.equal(
		await page.evaluate(() => window.__adminNavigationMarker),
		'hydrated',
		'Navigation should stay within the app'
	);
	await page.screenshot({ path: join(screenshotDir, 'course-detail.png'), fullPage: true });
	await testCourseReorder({
		page,
		context,
		course,
		modules,
		lessons,
		mutations,
		origin,
		screenshotDir,
		failNext: () => {
			failNextMutation = true;
		},
		holdMutation: () => {
			let release;
			mutationGate = new Promise((resolve) => {
				release = resolve;
			});
			return () => {
				mutationGate = null;
				release();
			};
		}
	});
	await page.getByRole('button', { name: 'Edit Kursus', exact: true }).click();
	await page.getByRole('heading', { name: 'Edit Kursus', exact: true }).waitFor();
	assert.equal(await page.title(), 'Edit Kursus | Admin - Gakkobit');
	assert.equal(await page.getByLabel('Judul', { exact: true }).inputValue(), course.title);
	await runQuestionSets();
	await page.goto(`${origin}/admin/content/course/new`, { waitUntil: 'networkidle' });
	await page.getByLabel('Judul', { exact: true }).fill('Kursus baru');
	await page.waitForFunction(
		() => JSON.parse(document.querySelector('input[name="payload"]').value).title === 'Kursus baru',
		undefined,
		{ timeout: 10000 }
	);
	const payload = JSON.parse(await page.locator('input[name="payload"]').inputValue());
	assert.equal(payload.title, 'Kursus baru');
	assert(!('module_id' in payload), 'Course payload must omit unrelated UUID fields');
	await clickAdminNavigation('Kursus & Materi');
	await page.getByRole('button', { name: `Aksi kursus ${course.title}`, exact: true }).click();
	await page.getByRole('menuitem', { name: `Lihat materi ${course.title}`, exact: true }).click();
	await page.getByRole('button', { name: 'Tambah Module', exact: true }).click();
	await page.getByRole('heading', { name: 'Buat Module' }).waitFor();
	assert.equal(
		await page.getByLabel('Judul', { exact: true }).inputValue(),
		'',
		'New resource form must reset its state'
	);
	assert.equal(
		await page
			.locator('form[action="?/save"]')
			.getByRole('combobox', { name: /^Kursus/ })
			.or(page.locator('form[action="?/save"]').getByRole('button', { name: /^Kursus/ }))
			.innerText(),
		course.title
	);
	assert.equal(
		JSON.parse(await page.locator('input[name="payload"]').inputValue()).course_id,
		course.id
	);
	await page.goto(`${origin}/admin/content/course/${course.id}`, { waitUntil: 'networkidle' });
	await page.getByLabel('Judul', { exact: true }).fill('N5 Draft Fixture');
	await page.getByRole('button', { name: 'Simpan Draft', exact: true }).click();
	await page.getByRole('status').filter({ hasText: 'Draft berhasil disimpan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	assert.equal(drafts.get(course.id).title, 'N5 Draft Fixture');
	await page.getByRole('button', { name: 'Terbitkan Perubahan', exact: true }).click();
	await page.getByRole('status').filter({ hasText: 'Konten berhasil diterbitkan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	assert.equal(course.title, 'N5 Draft Fixture');
	await page.getByRole('button', { name: 'Hapus', exact: true }).click();
	await page.getByRole('button', { name: 'Ya, hapus atau arsipkan', exact: true }).click();
	await page.waitForURL('**/admin/courses');
	assert(course.archived_at, 'Content with history must be archived');
	await page.goto(`${origin}/admin/content/course/${course.id}`, { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Pulihkan', exact: true }).click();
	await page.getByRole('status').filter({ hasText: 'Arsip dipulihkan sebagai draft.' }).waitFor();
	await page.waitForLoadState('networkidle');
	assert.equal(course.archived_at, null);
	await page.goto(`${origin}/admin/users`, { waitUntil: 'networkidle' });
	await page
		.getByRole('button', { name: `Aksi pengguna ${managedUser.display_name}`, exact: true })
		.click();
	await page.getByRole('menuitem', { name: 'Jadikan Admin', exact: true }).click();
	await page
		.getByRole('status')
		.filter({ hasText: 'Role pengguna berhasil diperbarui.' })
		.waitFor();
	await page.waitForLoadState('networkidle');
	assert.equal(managedUser.role, 'Admin');
	assert.equal(await page.title(), 'Kelola Pengguna | Admin - Gakkobit');
	await clickAdminNavigation('Level & Harga');
	await page.getByRole('heading', { name: 'Level & Harga', exact: true }).waitFor();
	assert.equal(await page.title(), 'Level & Harga | Admin - Gakkobit');
	await page.getByRole('button', { name: 'Aksi level N5', exact: true }).click();
	await page.getByRole('menuitem', { name: 'Edit N5', exact: true }).click();
	await page.getByRole('heading', { name: 'Edit Level N5', exact: true }).waitFor();
	assert.equal(await page.title(), 'Edit Level N5 | Admin - Gakkobit');
	const priceInput = page.getByRole('spinbutton', { name: 'Harga Paket (Rp)' });
	await priceInput.fill('149000');
	await page.getByRole('button', { name: 'Tambah Poin' }).click();
	await page.getByPlaceholder('Poin manfaat 2').fill('Simulasi Ujian JLPT N5');
	await page.getByRole('button', { name: 'Simpan Level' }).click();
	await page.getByRole('status').filter({ hasText: 'Level berhasil disimpan.' }).waitFor();
	assert.equal(fixtureLevel.price, 149000);
	assert.deepEqual(fixtureLevel.points, ['Modul Hiragana lengkap', 'Simulasi Ujian JLPT N5']);
	// One module prerequisite: hidden for entry content, search, replace, reload, publish and clear.
	backendRequests = [];
	await page.goto(`${origin}/admin/content/module/${modules[0].id}`, { waitUntil: 'networkidle' });
	assert.equal(await page.title(), 'Edit Module | Admin - Gakkobit');
	assert(!backendRequests.some((path) => path.startsWith('/api/v1/admin/catalog')));
	const modulePicker = page.getByRole('combobox', { name: 'Prasyarat module', exact: true });
	const moduleForm = page.locator('#course-content-form');
	assert.equal(await modulePicker.count(), 0, 'Entry module hides its prerequisite picker');
	await page.getByRole('checkbox', { name: 'Module awal (is_entry)', exact: true }).uncheck();
	await modulePicker.fill('Hiragana');
	await page.getByText('Tidak ada hasil.', { exact: true }).waitFor();
	assert.equal(
		await page.getByRole('option', { name: /Hiragana/ }).count(),
		0,
		'Cannot select self'
	);
	await modulePicker.fill('Katakana');
	await page.getByRole('option', { name: /Katakana/ }).waitFor();
	await modulePicker.press('Enter');
	await moduleForm.getByText('Katakana', { exact: true }).waitFor();
	assert.deepEqual(
		JSON.parse(await page.locator('input[name="payload"]').inputValue()).module_prerequisites,
		[modules[1].id]
	);
	await modulePicker.fill('Kanji');
	await page.getByRole('option', { name: /Kanji/ }).click();
	await moduleForm.getByText('Kanji', { exact: true }).waitFor();
	assert.deepEqual(
		JSON.parse(await page.locator('input[name="payload"]').inputValue()).module_prerequisites,
		[modules[2].id],
		'A new selection replaces the previous prerequisite'
	);
	await modulePicker.click();
	await page.screenshot({ path: join(screenshotDir, 'module-prerequisites.png'), fullPage: true });
	await modulePicker.press('Escape');
	await page.getByRole('button', { name: 'Simpan Draft', exact: true }).click();
	await page.getByRole('status').filter({ hasText: 'Draft berhasil disimpan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	assert.deepEqual(drafts.get(modules[0].id).module_prerequisites, [modules[2].id]);
	assert.deepEqual(modules[0].module_prerequisites, [], 'Draft must not change live prerequisites');
	await page.reload({ waitUntil: 'networkidle' });
	await moduleForm.getByText('Kanji', { exact: true }).waitFor();
	assert.equal(await page.getByRole('checkbox', { name: /Module awal/ }).isChecked(), false);
	await page.getByRole('button', { name: 'Terbitkan Perubahan', exact: true }).click();
	await page.getByRole('status').filter({ hasText: 'Konten berhasil diterbitkan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	assert.deepEqual(modules[0].module_prerequisites, [modules[2].id]);
	assert.equal(modules[0].is_entry, false);
	await page
		.getByRole('button', { name: 'Kosongkan pilihan Prasyarat module', exact: true })
		.click();
	await page.getByRole('button', { name: 'Simpan Draft', exact: true }).click();
	await page.getByRole('status').filter({ hasText: 'Draft berhasil disimpan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	await page.getByRole('button', { name: 'Terbitkan Perubahan', exact: true }).click();
	await page.getByRole('status').filter({ hasText: 'Konten berhasil diterbitkan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	assert.deepEqual(modules[0].module_prerequisites, []);
	await modulePicker.fill('Katakana');
	await page.getByRole('option', { name: /Katakana/ }).click();
	await page.getByRole('checkbox', { name: 'Module awal (is_entry)', exact: true }).check();
	assert.equal(await modulePicker.count(), 0);
	assert.deepEqual(
		JSON.parse(await page.locator('input[name="payload"]').inputValue()).module_prerequisites,
		[]
	);
	await page.getByRole('button', { name: 'Simpan Draft', exact: true }).click();
	await page.getByRole('status').filter({ hasText: 'Draft berhasil disimpan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	await page.getByRole('button', { name: 'Terbitkan Perubahan', exact: true }).click();
	await page.getByRole('status').filter({ hasText: 'Konten berhasil diterbitkan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	assert.equal(modules[0].is_entry, true);
	assert.deepEqual(modules[0].module_prerequisites, []);
	// New editors search only after typing, and clearing the input resets the results.
	const courseReferenceRequests = () =>
		backendRequests.filter(
			(path) =>
				/\/admin\/(catalog|lessons|modules)(?:[/?]|$)/.test(path) &&
				path !== '/api/v1/admin/lessons/preview'
		);

	backendRequests = [];
	await page.goto(`${origin}/admin/content/lesson/new`, { waitUntil: 'networkidle' });
	const lessonModule = page.getByRole('combobox', { name: 'Module', exact: true });
	await lessonModule.click();
	await page.getByText('Ketik untuk mencari.', { exact: true }).waitFor();
	await lessonModule.fill('Hiragana');
	await page.getByRole('option', { name: 'Hiragana', exact: true }).click();
	assert.deepEqual(courseReferenceRequests(), [
		'/api/v1/admin/modules?page=1&limit=20&search=Hiragana'
	]);
	assert.equal(
		JSON.parse(await page.locator('#course-content-form input[name="payload"]').inputValue())
			.module_id,
		modules[0].id
	);
	const newLessonPrerequisite = page.getByRole('combobox', {
		name: 'Prasyarat lesson',
		exact: true
	});
	await newLessonPrerequisite.fill('Baris A');
	await page.getByRole('option', { name: lessons[0].title, exact: true }).click();
	const lessonPayload = page.locator('#course-content-form input[name="payload"]');
	assert.deepEqual(JSON.parse(await lessonPayload.inputValue()).lesson_prerequisites, [
		lessons[0].id
	]);
	await page
		.getByRole('button', { name: 'Kosongkan pilihan Prasyarat lesson', exact: true })
		.click();
	assert.deepEqual(JSON.parse(await lessonPayload.inputValue()).lesson_prerequisites, []);

	// Existing lesson prerequisite is cleared when entry content is saved and published.
	await page.goto(`${origin}/admin/content/lesson/${lessons[1].id}`, { waitUntil: 'networkidle' });
	assert.equal(await page.title(), 'Edit Lesson | Admin - Gakkobit');
	await openLessonEditor(page);
	assert.equal(
		await lessonHTMLValue(page),
		lessons[1].content.content,
		'Opening the editor preserves untouched source line endings'
	);
	await closeLessonEditor(page);
	const lessonPicker = page.getByRole('combobox', { name: 'Prasyarat lesson', exact: true });
	await page.getByText(lessons[0].title, { exact: true }).waitFor();
	await lessonPicker.fill('Baris');
	await page.getByRole('option', { name: /Baris A/ }).waitFor();
	assert.equal(await page.getByRole('option', { name: /Baris KA/ }).count(), 0);
	await page.getByRole('option', { name: /Baris A/ }).click();
	await page.getByRole('checkbox', { name: 'Lesson awal (is_entry)', exact: true }).check();
	assert.equal(await lessonPicker.count(), 0);
	await page.getByRole('button', { name: 'Simpan Draft', exact: true }).click();
	await page.getByRole('status').filter({ hasText: 'Draft berhasil disimpan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	assert.deepEqual(drafts.get(lessons[1].id).lesson_prerequisites, []);
	await page.reload({ waitUntil: 'networkidle' });
	assert.equal(await lessonPicker.count(), 0);
	assert.equal(await page.getByRole('checkbox', { name: /Lesson awal/ }).isChecked(), true);
	await page.getByRole('button', { name: 'Terbitkan Perubahan', exact: true }).click();
	await page.getByRole('status').filter({ hasText: 'Konten berhasil diterbitkan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	assert.deepEqual(lessons[1].lesson_prerequisites, []);
	assert.equal(lessons[1].is_entry, true);
	await page.goto(`${origin}/admin/content/lesson/${lessons[0].id}`, { waitUntil: 'networkidle' });
	assert.equal(await page.getByRole('button', { name: 'Visual', exact: true }).count(), 0);
	await testLessonEditor(page);
	const lessonHTML = await readFile(
		new URL('./fixtures/lesson-vocabulary.html', import.meta.url),
		'utf8'
	);
	await openLessonEditor(page);
	await page.getByLabel('Kode HTML', { exact: true }).fill(lessonHTML);
	await waitForLessonHTML(page, lessonHTML);
	await page
		.frameLocator('iframe[title="Preview langsung konten lesson"]')
		.getByText('3. Contoh Kosakata', { exact: true })
		.waitFor();
	await page.getByLabel('Kode HTML', { exact: true }).press('Control+Home');
	await page.locator('.cm-editor').screenshot({ path: join(screenshotDir, 'lesson-html.png') });
	await page.getByRole('dialog').screenshot({ path: join(screenshotDir, 'lesson-dialog.png') });
	await closeLessonEditor(page);
	await page.getByLabel('Tips tambahan', { exact: true }).fill('Latih kosakata あか setiap hari.');
	await page
		.frameLocator('iframe[title="Preview konten lesson"]')
		.getByText('3. Contoh Kosakata', { exact: true })
		.waitFor();
	assert(backendRequests.some((request) => request === '/api/v1/admin/lessons/preview'));
	await page.screenshot({ path: join(screenshotDir, 'lesson-preview.png'), fullPage: true });
	assert.equal(await lessonHTMLValue(page), lessonHTML);
	failNextMutation = true;
	await submitContentWithLoading('save');
	await page
		.getByRole('status')
		.filter({ hasText: 'Fixture: operasi gagal. Silakan coba lagi.' })
		.waitFor();
	assert.equal(await lessonHTMLValue(page), lessonHTML, 'Failed save preserves HTML');
	await submitContentWithLoading('save');
	await page.getByRole('status').filter({ hasText: 'Draft berhasil disimpan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	assert.equal(drafts.get(lessons[0].id).content.content, lessonHTML);
	assert.equal(drafts.get(lessons[0].id).content.tips, 'Latih kosakata あか setiap hari.');
	await page.reload({ waitUntil: 'networkidle' });
	await page.locator('iframe[title="Preview konten lesson"]').waitFor();
	assert.equal(await lessonHTMLValue(page), lessonHTML);
	failNextMutation = true;
	await submitContentWithLoading('publish');
	await page
		.getByRole('status')
		.filter({ hasText: 'Fixture: operasi gagal. Silakan coba lagi.' })
		.waitFor();
	assert(drafts.has(lessons[0].id), 'Failed publication keeps the saved draft');
	await submitContentWithLoading('publish');
	await page.getByRole('status').filter({ hasText: 'Konten berhasil diterbitkan.' }).waitFor();
	await page.waitForLoadState('networkidle');
	assert.equal(lessons[0].content.content, lessonHTML);
	await page.goto(`${origin}/admin`, { waitUntil: 'networkidle' });
	await page.getByRole('heading', { name: 'Ringkasan Admin', exact: true }).waitFor();
	assert.equal(await page.title(), 'Ringkasan Admin - Gakkobit');
	await page.getByRole('button', { name: /^1 Kursus$/ }).click();
	await page.waitForURL('**/admin/courses');
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto(`${origin}/admin/courses`, { waitUntil: 'networkidle' });
	await page.getByText(course.title).waitFor();
	assert(
		await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
		'Mobile layout must not overflow horizontally'
	);
	assert.equal(
		await page
			.locator('[data-admin-shell]')
			.evaluate((element) => getComputedStyle(element).paddingLeft),
		'16px'
	);
	assert.equal(
		await page
			.locator('[data-admin-shell] .space-y-6')
			.first()
			.evaluate((element) => getComputedStyle(element.firstElementChild).marginBottom),
		'24px'
	);
	await page.screenshot({ path: join(screenshotDir, 'courses-mobile.png'), fullPage: true });
	await page.goto(`${origin}/admin/content/lesson/${lessons[1].id}`, { waitUntil: 'networkidle' });
	await openLessonEditor(page);
	const mobileEditor = page.getByRole('textbox', { name: 'Kode HTML', exact: true });
	await mobileEditor.fill(`<p style="color: red">${'あいうえお'.repeat(100)}</p>`);
	assert(
		await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
		'HTML editor must wrap long lines within the mobile viewport'
	);
	await mobileEditor.screenshot({ path: join(screenshotDir, 'lesson-html-mobile.png') });
	await page
		.locator('[data-slot="tabs"]')
		.screenshot({ path: join(screenshotDir, 'lesson-tabs-mobile.png') });
	await page
		.getByRole('dialog')
		.screenshot({ path: join(screenshotDir, 'lesson-dialog-mobile.png') });
	await page.getByRole('tab', { name: 'Preview', exact: true }).click();
	await page
		.frameLocator('iframe[title="Preview langsung konten lesson"]')
		.getByText('あいうえお'.repeat(100), { exact: true })
		.waitFor();
	await page
		.getByRole('dialog')
		.screenshot({ path: join(screenshotDir, 'lesson-dialog-mobile-preview.png') });
	await closeLessonEditor(page);
	assert.equal(await lessonPicker.count(), 0, 'Entry lesson hides picker on mobile too');
	await page.getByRole('checkbox', { name: 'Lesson awal (is_entry)', exact: true }).uncheck();
	await lessonPicker.fill('Baris');
	await page.getByRole('option', { name: /Baris A/ }).waitFor();
	assert(
		await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
		'Prerequisite combobox must fit the mobile viewport'
	);
	await page.screenshot({
		path: join(screenshotDir, 'lesson-prerequisites-mobile.png'),
		fullPage: true
	});
	assert.deepEqual(errors, [], 'Admin navigation must not produce browser errors');
	await page.setViewportSize({ width: 1440, height: 1000 });
	await runKanaTemplates();
	assert.deepEqual(errors, [], 'Kana templates must not produce browser errors');
	await page.goto(`${origin}/admin/levels`, { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: `Aksi level ${fixtureLevel.code}`, exact: true }).click();
	await page
		.getByRole('menuitem', { name: `Hapus level ${fixtureLevel.code}`, exact: true })
		.click();
	await page.getByRole('dialog').getByRole('button', { name: 'Hapus Level', exact: true }).click();
	await page
		.getByRole('status')
		.filter({ hasText: `Level “${fixtureLevel.code}” berhasil dihapus.` })
		.waitFor();
	await page.waitForLoadState('networkidle');
	assert.equal(
		await page
			.getByRole('button', { name: `Aksi level ${fixtureLevel.code}`, exact: true })
			.count(),
		0,
		'Deleted level must disappear from table'
	);
	await page.goto(`${origin}/admin/courses`, { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: `Aksi kursus ${course.title}`, exact: true }).click();
	await page.getByRole('menuitem', { name: `Hapus kursus ${course.title}`, exact: true }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Hapus Kursus', exact: true }).click();
	await page
		.getByRole('status')
		.filter({ hasText: `Kursus “${course.title}” berhasil dihapus.` })
		.waitFor();
	await page.waitForLoadState('networkidle');
	await page.goto(`${origin}/admin/users`, { waitUntil: 'networkidle' });
	await page
		.getByRole('button', { name: `Aksi pengguna ${managedUser.display_name}`, exact: true })
		.click();
	await page
		.getByRole('menuitem', { name: `Hapus pengguna ${managedUser.display_name}`, exact: true })
		.click();
	await page
		.getByRole('dialog')
		.getByRole('button', { name: 'Hapus Pengguna', exact: true })
		.click();
	await page
		.getByRole('status')
		.filter({ hasText: `Pengguna “${managedUser.display_name}” berhasil dihapus.` })
		.waitFor();
	await page.waitForLoadState('networkidle');
	assert.equal(
		await page
			.getByRole('button', { name: `Aksi pengguna ${managedUser.display_name}`, exact: true })
			.count(),
		0,
		'Deleted user must disappear from table'
	);
	assert.deepEqual(errors, [], 'Admin table delete flows must not produce browser errors');
	await page.goto(`${origin}/admin/content/unsupported/new`, { waitUntil: 'networkidle' });
	assert.equal(new URL(page.url()).pathname, '/admin', 'Unknown content kinds must redirect');
	assert(
		allBackendRequests.every(
			(path) =>
				!path.startsWith('/api/v1/admin/content/') &&
				!path.startsWith('/api/v1/admin/lesson-content/')
		),
		'Admin API calls must use the migrated resource URLs'
	);
	for (const path of [
		'/api/v1/admin/courses',
		'/api/v1/admin/question-sets',
		'/api/v1/admin/lessons/preview'
	])
		assert(
			allBackendRequests.some((req) => req === path || req.startsWith(path + '?')),
			`Expected migrated API request: ${path}`
		);
	for (const path of ['/api/v1/admin/modules/reorder', '/api/v1/admin/lessons/reorder'])
		assert(
			mutations.some((mutation) => mutation.method === 'POST' && mutation.path === path),
			`Expected migrated reorder: ${path}`
		);
	assert.deepEqual(
		transportViolations,
		[],
		'Admin transport must use the proxy and server credentials'
	);
	console.log(
		`PASS: course list/detail, keyboard and SPA navigation, course/question set editors, proxy serialization, form reset, draft/publish/archive/restore, user roles, HTML editor and lesson preview, prerequisite workflows, dashboard, mobile spacing, Kotoba API CRUD/ordering/private media/audio/retry, kana template filters/upload/preview/canvas/create/edit, upload retention and writing template selection. Screenshots: ${screenshotDir}`
	);
} catch (error) {
	console.error('Browser errors:', errors);
	console.error(error);
	console.error('Recent upstream requests:', allBackendRequests.slice(-12));
	await mkdir(screenshotDir, { recursive: true });
	await page
		?.screenshot({ path: join(screenshotDir, 'failure.png'), fullPage: true, timeout: 5000 })
		.catch(() => {});
	console.error(serverLog.slice(-4000));
	throw error;
} finally {
	await browser?.close();
	vite.kill();
	api.closeAllConnections();
	await new Promise((resolve) => api.close(resolve));
}
