import {
	courseAdminContentSchemas,
	courseAdminReorderRequestSchema,
	courseAdminPreviewLessonRequestSchema,
	courseAdminLevelRequestSchema
} from '$features/course/domain/schemas/course-admin-request.schema';
import { courseAdminContentKind } from '$features/course/data/course-admin-endpoints';
import {
	questionAdminSetContentSchema,
	questionKanaTemplateInputSchema,
	questionKanaTemplateUploadSchema
} from '$features/question/domain/schemas/question-admin-request.schema';
import { userAdminChangeRoleRequestSchema } from '$features/user/domain/schemas/user-admin-request.schema';
import type { z } from 'zod';
import {
	googleSignInRequestSchema,
	refreshTokenRequestSchema,
	registerRequestSchema,
	signInRequestSchema,
	signOutRequestSchema
} from '$features/auth/domain/schemas/auth-request.schema';
import {
	updateLessonProgressSchema,
	updateModuleProgressSchema
} from '$features/course/domain/schemas/progress-request.schema';
import { submitAttemptRequestSchema } from '$features/question/domain/schemas/attempt-request.schema';
import { parseRequest, RequestValidationError } from './validation';
import {
	createKotobaTopicSchema,
	updateKotobaTopicSchema
} from '$features/kotoba/domain/schemas/kotoba-request.schema';
import {
	srsEnrollRequestSchema,
	submitSrsReviewRequestSchema
} from '$features/srs/domain/schemas/srs-request.schema';
import { practiceCompleteRequestSchema } from '$features/activity/domain/schemas/activity-request.schema';
import {
	updateKanjiAdminRequestSchema,
	updateKanjiRadicalRequestSchema
} from '$features/kanji/domain/schemas/kanji-request.schema';
import {
	createGrammarPointRequestSchema,
	createGrammarTopicRequestSchema,
	updateGrammarPointRequestSchema,
	updateGrammarTopicRequestSchema
} from '$features/grammar/domain/schemas/grammar-request.schema';
import {
	createReadingAdminRequestSchema,
	previewReadingAdminRequestSchema,
	updateReadingAdminRequestSchema
} from '$features/reading/domain/schemas/reading-request.schema';
import {
	answerListeningItemRequestSchema,
	createListeningSetAdminRequestSchema,
	startListeningAttemptRequestSchema,
	submitListeningAttemptRequestSchema,
	updateListeningSetAdminRequestSchema
} from '$features/listening/domain/schemas/listening-request.schema';
import { recordSpeakingResultRequestSchema } from '$features/speaking/domain/schemas/speaking-request.schema';

function requestSchema(method: string, pathname: string): z.ZodType | undefined {
	if (method === 'POST') {
		switch (pathname) {
			case '/api/v1/auth/register':
				return registerRequestSchema;
			case '/api/v1/auth/signin':
				return signInRequestSchema;
			case '/api/v1/auth/google':
				return googleSignInRequestSchema;
			case '/api/v1/auth/token':
				return refreshTokenRequestSchema;
			case '/api/v1/auth/signout':
				return signOutRequestSchema;
			case '/api/v1/admin/templates':
			case '/api/v1/admin/templates/preview':
				return questionKanaTemplateUploadSchema;
			case '/api/v1/admin/lessons/preview':
				return courseAdminPreviewLessonRequestSchema;
			case '/api/v1/admin/levels':
				return courseAdminLevelRequestSchema;
			case '/api/v1/admin/kotoba/topics':
				return createKotobaTopicSchema;
			case '/api/v1/admin/grammar/topics':
				return createGrammarTopicRequestSchema;
			case '/api/v1/admin/grammar/points':
				return createGrammarPointRequestSchema;
			case '/api/v1/admin/readings/preview':
				return previewReadingAdminRequestSchema;
			case '/api/v1/admin/readings':
				return createReadingAdminRequestSchema;
			case '/api/v1/admin/listening/sets':
				return createListeningSetAdminRequestSchema;
			case '/api/v1/srs/enrollments':
				return srsEnrollRequestSchema;
			case '/api/v1/srs/reviews':
				return submitSrsReviewRequestSchema;
			case '/api/v1/practice/complete':
				return practiceCompleteRequestSchema;
			case '/api/v1/speaking/results':
				return recordSpeakingResultRequestSchema;
		}
		if (/^\/api\/v1\/question-sets\/[^/]+\/attempts\/[^/]+\/submit$/.test(pathname))
			return submitAttemptRequestSchema;
		if (/^\/api\/v1\/listening\/sets\/[^/]+\/attempts$/.test(pathname))
			return startListeningAttemptRequestSchema;
		if (/^\/api\/v1\/listening\/attempts\/[^/]+\/answer$/.test(pathname))
			return answerListeningItemRequestSchema;
		if (/^\/api\/v1\/listening\/attempts\/[^/]+\/submit$/.test(pathname))
			return submitListeningAttemptRequestSchema;
		const reorder = pathname.match(/^\/api\/v1\/admin\/([^/]+)\/reorder$/);
		const reorderKind = reorder && courseAdminContentKind(reorder[1]);
		if (reorderKind === 'module' || reorderKind === 'lesson')
			return courseAdminReorderRequestSchema;
	}
	if (method === 'PUT') {
		if (/^\/api\/v1\/admin\/kotoba\/topics\/[^/]+$/.test(pathname)) return updateKotobaTopicSchema;
		if (/^\/api\/v1\/admin\/kanji\/radicals\/[^/]+$/.test(pathname))
			return updateKanjiRadicalRequestSchema;
		if (/^\/api\/v1\/admin\/kanji\/[^/]+$/.test(pathname)) return updateKanjiAdminRequestSchema;
		if (/^\/api\/v1\/admin\/grammar\/topics\/[^/]+$/.test(pathname))
			return updateGrammarTopicRequestSchema;
		if (/^\/api\/v1\/admin\/grammar\/points\/[^/]+$/.test(pathname))
			return updateGrammarPointRequestSchema;
		if (/^\/api\/v1\/admin\/readings\/[^/]+$/.test(pathname))
			return updateReadingAdminRequestSchema;
		if (/^\/api\/v1\/admin\/listening\/sets\/[^/]+$/.test(pathname))
			return updateListeningSetAdminRequestSchema;
		if (/^\/api\/v1\/courses\/[^/]+\/modules\/[^/]+\/progress$/.test(pathname))
			return updateModuleProgressSchema;
		if (/^\/api\/v1\/lessons\/[^/]+\/progress$/.test(pathname)) return updateLessonProgressSchema;
	}
	if (method === 'PATCH') {
		if (/^\/api\/v1\/admin\/levels\/[^/]+$/.test(pathname))
			return courseAdminLevelRequestSchema;
		if (/^\/api\/v1\/admin\/users\/[^/]+\/role$/.test(pathname))
			return userAdminChangeRoleRequestSchema;
		if (/^\/api\/v1\/admin\/templates\/[^/]+$/.test(pathname))
			return questionKanaTemplateInputSchema;
	}
	if (
		(method === 'POST' && pathname === '/api/v1/admin/question-sets') ||
		(method === 'PATCH' && /^\/api\/v1\/admin\/question-sets\/[^/]+$/.test(pathname))
	)
		return questionAdminSetContentSchema;
	const content = pathname.match(/^\/api\/v1\/admin\/([^/]+)(\/[^/]+)?$/);
	const kind = content && courseAdminContentKind(content[1]);
	if (kind && content && ((method === 'POST' && !content[2]) || (method === 'PATCH' && content[2])))
		return courseAdminContentSchemas[kind];
	return undefined;
}

export function hasApiRequestSchema(method: string, pathname: string): boolean {
	return requestSchema(method, pathname) !== undefined;
}

export function validateApiRequestBody(
	method: string,
	pathname: string,
	body: ArrayBuffer
): ArrayBuffer {
	const schema = requestSchema(method, pathname);
	// Bodyless operations and routes outside the app's mutation contracts retain
	// their existing transport behavior. The backend validates its own API too.
	if (!schema) return body;
	let input: unknown;
	try {
		input = JSON.parse(new TextDecoder().decode(body));
	} catch {
		throw new RequestValidationError('Body request harus berupa JSON yang valid.');
	}
	const validated = parseRequest(schema, input);
	return new TextEncoder().encode(JSON.stringify(validated)).buffer;
}
