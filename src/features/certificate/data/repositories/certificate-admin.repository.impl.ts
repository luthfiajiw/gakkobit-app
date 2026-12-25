import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { Certificate, CertificateCorrection } from '../../domain/entities/certificate.entity';
import type { CertificateAdminRepository } from '../../domain/repositories/certificate.repository';

export class CertificateAdminRepositoryImpl implements CertificateAdminRepository {
	constructor(private readonly fetcher: typeof fetch) {}

	list(params: URLSearchParams): Promise<{ items: Certificate[]; total: number }> {
		return v4Request<{ items: Certificate[]; total: number }>(
			`/admin/certificates?${params}`,
			undefined,
			this.fetcher
		);
	}

	corrections(params: URLSearchParams): Promise<CertificateCorrection[]> {
		return v4Request<CertificateCorrection[]>(
			`/admin/certificates/correction-requests?${params}`,
			undefined,
			this.fetcher
		);
	}

	revoke(id: string, reason: string): Promise<null> {
		return v4Request<null>(
			`/admin/certificates/${encodeURIComponent(id)}/revoke`,
			jsonRequest('POST', { reason }),
			this.fetcher
		);
	}

	reissue(id: string, reason: string): Promise<Certificate> {
		return v4Request<Certificate>(
			`/admin/certificates/${encodeURIComponent(id)}/reissue`,
			jsonRequest('POST', { reason }),
			this.fetcher
		);
	}
}
