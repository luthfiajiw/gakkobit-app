import { jsonRequest, v4Request } from '$lib/api/v4-request';
import { HttpError } from '$lib/http/http-error';
import type {
	AvailableCertificateCourse,
	Certificate,
	CertificateEligibility,
	CertificateInput,
	CertificateVerification
} from '../../domain/entities/certificate.entity';
import type { CertificateRepository } from '../../domain/repositories/certificate.repository';

export class CertificateRepositoryImpl implements CertificateRepository {
	constructor(private readonly fetcher: typeof fetch) {}

	list(): Promise<Certificate[]> {
		return v4Request<Certificate[]>('/certificates', undefined, this.fetcher);
	}

	available(): Promise<AvailableCertificateCourse[]> {
		return v4Request<AvailableCertificateCourse[]>('/certificates/available', undefined, this.fetcher);
	}

	get(id: string): Promise<Certificate> {
		return v4Request<Certificate>(`/certificates/${encodeURIComponent(id)}`, undefined, this.fetcher);
	}

	eligibility(courseId: string): Promise<CertificateEligibility> {
		return v4Request<CertificateEligibility>(
			`/courses/${encodeURIComponent(courseId)}/certificate-eligibility`,
			undefined,
			this.fetcher
		);
	}

	issue(input: CertificateInput): Promise<Certificate> {
		return v4Request<Certificate>('/certificates', jsonRequest('POST', input), this.fetcher);
	}

	retry(id: string): Promise<Certificate> {
		return v4Request<Certificate>(
			`/certificates/${encodeURIComponent(id)}/retry`,
			{ method: 'POST' },
			this.fetcher
		);
	}

	correct(id: string, recipientName: string): Promise<string> {
		return v4Request<string>(
			`/certificates/${encodeURIComponent(id)}/correction-requests`,
			jsonRequest('POST', { recipient_name: recipientName }),
			this.fetcher
		);
	}

	verify(code: string): Promise<CertificateVerification> {
		return v4Request<CertificateVerification>(
			`/certificates/verify/${encodeURIComponent(code)}`,
			undefined,
			this.fetcher
		);
	}

	async preview(input: CertificateInput): Promise<Blob> {
		const response = await this.fetcher(
			'/api/v1/certificates/preview',
			jsonRequest('POST', input)
		);
		if (!response.ok) {
			const payload = await response.json().catch(() => null);
			throw new HttpError(response.status, payload?.error ?? 'Pratinjau belum tersedia.');
		}
		return response.blob();
	}
}
