import { describe, expect, it } from 'vitest';
import { resolveSafeRedirectPath } from './auth-redirect';

describe('resolveSafeRedirectPath', () => {
	it('accepts safe relative application paths with query strings', () => {
		expect(resolveSafeRedirectPath('/dashboard')).toBe('/dashboard');
		expect(resolveSafeRedirectPath('/courses/123/lessons?lesson=456')).toBe(
			'/courses/123/lessons?lesson=456'
		);
	});

	it('rejects external URLs, protocol-relative URLs, backslashes, and auth/api routes', () => {
		expect(resolveSafeRedirectPath(null)).toBeNull();
		expect(resolveSafeRedirectPath('')).toBeNull();
		expect(resolveSafeRedirectPath('https://evil.example/phish')).toBeNull();
		expect(resolveSafeRedirectPath('//evil.example/phish')).toBeNull();
		expect(resolveSafeRedirectPath('/\\evil.example')).toBeNull();
		expect(resolveSafeRedirectPath('/signin')).toBeNull();
		expect(resolveSafeRedirectPath('/signin?redirectTo=/dashboard')).toBeNull();
		expect(resolveSafeRedirectPath('/register')).toBeNull();
		expect(resolveSafeRedirectPath('/api/v1/courses')).toBeNull();
	});
});
