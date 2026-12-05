import { describe, expect, it } from 'vitest';
import { JapaneseSpeechCache } from './cache';

describe('JapaneseSpeechCache', () => {
	it('evicts least-recently-used entries by byte budget and skips oversized items', () => {
		const cache = new JapaneseSpeechCache(8);
		cache.set('a', new ArrayBuffer(4));
		cache.set('b', new ArrayBuffer(4));
		expect(cache.byteSize).toBe(8);

		// Touch 'a' so 'b' becomes least-recently-used.
		expect(cache.get('a')).toBeDefined();
		cache.set('c', new ArrayBuffer(4));
		expect(cache.get('b')).toBeUndefined();
		expect(cache.get('a')).toBeDefined();
		expect(cache.byteSize).toBe(8);

		// Overwrite existing entry with smaller buffer.
		cache.set('c', new ArrayBuffer(2));
		cache.set('d', new ArrayBuffer(2));
		expect(cache.get('a')).toBeDefined();
		expect(cache.byteSize).toBe(8);

		// Oversized entry is rejected without disturbing existing entries.
		cache.set('huge', new ArrayBuffer(9));
		expect(cache.get('huge')).toBeUndefined();
		expect(cache.byteSize).toBe(8);

		cache.clear();
		expect(cache.byteSize).toBe(0);
		expect(cache.get('a')).toBeUndefined();
	});
});
