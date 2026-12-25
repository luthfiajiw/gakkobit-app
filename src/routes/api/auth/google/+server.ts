import { proxyAuthSignIn } from '$lib/server/auth-route';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = (event) => proxyAuthSignIn(event, '/api/v1/auth/google');
