import { describe, expect, it } from 'vitest';
import { sanitizeHtml } from './sanitize-html';

describe('sanitizeHtml', () => {
	it('returns empty string for empty or nullish input', () => {
		expect(sanitizeHtml('')).toBe('');
		expect(sanitizeHtml(null)).toBe('');
		expect(sanitizeHtml(undefined)).toBe('');
	});

	it('strips script tags and inline event handlers while keeping safe formatting and ruby tags', () => {
		const dirty =
			'<p><ruby><rb>日本</rb><rt>にほん</rt></ruby><img src=x onerror="alert(1)"><script>alert(2)</script></p>';
		const clean = sanitizeHtml(dirty);
		expect(clean).toContain('<ruby><rb>日本</rb><rt>にほん</rt></ruby>');
		expect(clean).not.toContain('<script');
		expect(clean).not.toContain('onerror');
	});
});
