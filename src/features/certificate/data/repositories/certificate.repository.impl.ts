import { requestFetch } from '#request-fetch';
import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type {
	AvailableCertificateCourse,
	Certificate,
	CertificateEligibility,
	CertificateInput,
	CertificateVerification
} from '../../domain/entities/certificate.entity';

export const certificateRepository = {
	list: () => v4Request<Certificate[]>('/certificates'),
	available: () => v4Request<AvailableCertificateCourse[]>('/certificates/available'),
	get: (id: string) => v4Request<Certificate>(`/certificates/${encodeURIComponent(id)}`),
	eligibility: (id: string) =>
		v4Request<CertificateEligibility>(`/courses/${encodeURIComponent(id)}/certificate-eligibility`),
	issue: (input: CertificateInput) => v4Request<Certificate>('/certificates', jsonRequest('POST', input)),
	retry: (id: string) => v4Request<Certificate>(`/certificates/${encodeURIComponent(id)}/retry`, { method: 'POST' }),
	correct: (id: string, name: string) =>
		v4Request<string>(`/certificates/${encodeURIComponent(id)}/correction-requests`,
			jsonRequest('POST', { recipient_name: name })),
	verify: (code: string) =>
		v4Request<CertificateVerification>(`/certificates/verify/${encodeURIComponent(code)}`),
	async preview(input: CertificateInput) {
		const response = await requestFetch('/api/v1/certificates/preview', jsonRequest('POST', input));
		if (!response.ok) {
			const payload = await response.json().catch(() => null);
			throw new Error(payload?.error ?? 'Pratinjau belum tersedia.');
		}
		return response.blob();
	}
};
