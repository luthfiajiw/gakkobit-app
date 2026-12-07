import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render } from 'svelte/server';

const resolveMock = vi.hoisted(() =>
	vi.fn((id: string) => {
		if (!id.startsWith('/')) {
			throw new Error(
				`Cannot use \`resolve(...)\` with a non-absolute pathname or route ID (got "${id}").`
			);
		}
		return `.${id}`;
	})
);

vi.mock('$app/paths', () => ({
	resolve: resolveMock
}));

import Button from './button.svelte';

describe('Button href resolution (SSR)', () => {
	beforeEach(() => {
		resolveMock.mockClear();
	});

	it('resolves raw internal pathnames starting with /', () => {
		const { body } = render(Button, {
			props: { href: '/review' }
		});

		expect(resolveMock).toHaveBeenCalledTimes(1);
		expect(resolveMock).toHaveBeenCalledWith('/review');
		expect(body).toContain('href="./review"');
	});

	it('preserves already-resolved relative paths without calling resolve again', () => {
		const { body } = render(Button, {
			props: { href: './review' }
		});

		expect(resolveMock).not.toHaveBeenCalled();
		expect(body).toContain('href="./review"');
	});

	it('preserves parent-relative paths without calling resolve again', () => {
		const { body } = render(Button, {
			props: { href: '../admin/kanji' }
		});

		expect(resolveMock).not.toHaveBeenCalled();
		expect(body).toContain('href="../admin/kanji"');
	});

	it('preserves external and protocol-relative URLs without calling resolve', () => {
		const httpsResult = render(Button, {
			props: { href: 'https://example.com/docs' }
		});
		const protocolRelativeResult = render(Button, {
			props: { href: '//cdn.example.com/asset' }
		});

		expect(resolveMock).not.toHaveBeenCalled();
		expect(httpsResult.body).toContain('href="https://example.com/docs"');
		expect(protocolRelativeResult.body).toContain('href="//cdn.example.com/asset"');
	});

	it('omits href and skips resolve when disabled', () => {
		const { body } = render(Button, {
			props: { href: '/review', disabled: true }
		});

		expect(resolveMock).not.toHaveBeenCalled();
		expect(body).not.toContain('href=');
		expect(body).toContain('aria-disabled="true"');
	});
});
