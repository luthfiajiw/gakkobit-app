export const KOTOBA_LIST_SEARCH_STORAGE_KEY = 'kotoba:list-search';

const ALLOWED_KOTOBA_LIST_PARAMS = [
	'level',
	'category',
	'sort',
	'search',
	'page',
	'limit',
	'practiceCourse'
] as const;

function sanitizeKotobaListParams(rawSearch: string): URLSearchParams {
	const input = new URLSearchParams(rawSearch);
	const output = new URLSearchParams();

	for (const key of ALLOWED_KOTOBA_LIST_PARAMS) {
		const value = input.get(key);
		if (value === null || value === '') continue;
		if (key === 'page' && (Number.parseInt(value, 10) || 1) <= 1) continue;
		output.set(key, value);
	}

	return output;
}

export function saveKotobaListSearch(search: string): void {
	if (typeof window === 'undefined') return;
	try {
		const sanitized = sanitizeKotobaListParams(search).toString();
		window.sessionStorage.setItem(KOTOBA_LIST_SEARCH_STORAGE_KEY, sanitized ? `?${sanitized}` : '');
	} catch {
		// Ignore environments where sessionStorage is unavailable.
	}
}

export function resolveKotobaListBackHref(
	basePath: string,
	currentPracticeCourse: string | null
): string {
	const fallbackParams = new URLSearchParams();
	if (currentPracticeCourse) {
		fallbackParams.set('practiceCourse', currentPracticeCourse);
	}
	const fallback = fallbackParams.toString() ? `${basePath}?${fallbackParams}` : basePath;

	if (typeof window === 'undefined') return fallback;

	try {
		const stored = window.sessionStorage.getItem(KOTOBA_LIST_SEARCH_STORAGE_KEY);
		if (stored === null) return fallback;

		const params = sanitizeKotobaListParams(stored);
		const storedCourse = params.get('practiceCourse');
		if ((storedCourse ?? null) !== (currentPracticeCourse ?? null)) {
			return fallback;
		}

		const query = params.toString();
		return query ? `${basePath}?${query}` : basePath;
	} catch {
		return fallback;
	}
}
