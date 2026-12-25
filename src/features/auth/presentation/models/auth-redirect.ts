const DISALLOWED_REDIRECT_PREFIXES = ['/signin', '/register', '/api'];

export function resolveSafeRedirectPath(value: string | null | undefined): string | null {
	if (!value) return null;
	const trimmed = value.trim();
	if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
		return null;
	}
	if (
		DISALLOWED_REDIRECT_PREFIXES.some(
			(prefix) => trimmed === prefix || trimmed.startsWith(`${prefix}/`) || trimmed.startsWith(`${prefix}?`)
		)
	) {
		return null;
	}
	return trimmed;
}
