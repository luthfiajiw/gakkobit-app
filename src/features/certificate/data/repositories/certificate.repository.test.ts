import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '$lib/http/http-error';
import { CertificateAdminRepositoryImpl } from './certificate-admin.repository.impl';
import { CertificateRepositoryImpl } from './certificate.repository.impl';

describe('CertificateRepositoryImpl & CertificateAdminRepositoryImpl', () => {
	it('verifies certificate and previews PDF via injected fetcher', async () => {
		const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValueOnce(
				Response.json({ success: true, data: { valid: true, certificate_code: 'CERT-1' } })
			)
			.mockResolvedValueOnce(new Response(blob, { status: 200 }));
		const repo = new CertificateRepositoryImpl(fetcher);

		const verification = await repo.verify('CERT-1');
		expect(verification.valid).toBe(true);
		expect(fetcher.mock.calls[0][0]).toBe('/api/v1/certificates/verify/CERT-1');

		const preview = await repo.preview({
			course_id: 'c1',
			recipient_name: 'Ayu',
			name_confirmed: true,
			verification_consent: true
		});
		expect(preview.size).toBeGreaterThan(0);
	});

	it('throws HttpError when preview fails', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValue(Response.json({ error: 'Tidak memenuhi syarat' }, { status: 400 }));
		const repo = new CertificateRepositoryImpl(fetcher);

		await expect(
			repo.preview({
				course_id: 'c1',
				recipient_name: 'Ayu',
				name_confirmed: true,
				verification_consent: true
			})
		).rejects.toSatisfy((err: unknown) => err instanceof HttpError && err.status === 400);
	});

	it('revokes certificates via admin endpoint', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValue(Response.json({ success: true, data: null }));
		const repo = new CertificateAdminRepositoryImpl(fetcher);

		await repo.revoke('cert-1', 'duplicate');
		expect(fetcher.mock.calls[0][0]).toBe('/api/v1/admin/certificates/cert-1/revoke');
		expect(fetcher.mock.calls[0][1]?.method).toBe('POST');
	});
});
