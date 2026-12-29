import { beforeEach, describe, expect, it } from 'vitest';
import {
	KOTOBA_LIST_SEARCH_STORAGE_KEY,
	resolveKotobaListBackHref,
	saveKotobaListSearch
} from './kotoba-navigation.model';

function installMemorySessionStorage() {
	const store = new Map<string, string>();
	const sessionStorage = {
		getItem: (key: string) => store.get(key) ?? null,
		setItem: (key: string, value: string) => {
			store.set(key, value);
		},
		clear: () => {
			store.clear();
		}
	};
	Object.defineProperty(globalThis, 'window', {
		value: { sessionStorage },
		configurable: true
	});
	return store;
}

describe('kotoba-navigation.model', () => {
	beforeEach(() => {
		installMemorySessionStorage();
	});

	it('saves allowed params and strips page=1 and unknown keys', () => {
		saveKotobaListSearch('?level=N5&page=1&category=Dasar&foo=bar');
		expect(window.sessionStorage.getItem(KOTOBA_LIST_SEARCH_STORAGE_KEY)).toBe(
			'?level=N5&category=Dasar'
		);

		saveKotobaListSearch('?level=N4&page=3&sort=title&search=makan&foo=bar');
		expect(window.sessionStorage.getItem(KOTOBA_LIST_SEARCH_STORAGE_KEY)).toBe(
			'?level=N4&sort=title&search=makan&page=3'
		);
	});

	it('restores saved pagination and filters when practiceCourse matches', () => {
		saveKotobaListSearch('?level=N5&page=2&category=Populer');
		expect(resolveKotobaListBackHref('/kotoba', null)).toBe(
			'/kotoba?level=N5&category=Populer&page=2'
		);

		saveKotobaListSearch('?level=N4&page=3&practiceCourse=course-1');
		expect(resolveKotobaListBackHref('/kotoba', 'course-1')).toBe(
			'/kotoba?level=N4&page=3&practiceCourse=course-1'
		);
	});

	it('falls back without leaking filters across different practiceCourse contexts', () => {
		saveKotobaListSearch('?level=N4&page=3&practiceCourse=course-1');
		expect(resolveKotobaListBackHref('/kotoba', 'course-2')).toBe(
			'/kotoba?practiceCourse=course-2'
		);
		expect(resolveKotobaListBackHref('/kotoba', null)).toBe('/kotoba');
	});
});
