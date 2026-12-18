import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { Certificate } from '../../domain/entities/certificate.entity';

export interface CertificateCorrection {
	id: string;
	certificate_id: string;
	requested_name: string;
	status: 'pending' | 'approved' | 'rejected';
	created_at: string;
}
export const certificateAdminRepository = {
	list: (params: URLSearchParams) => v4Request<{ items: Certificate[]; total: number }>('/admin/certificates?' + params),
	corrections: (params: URLSearchParams) => v4Request<CertificateCorrection[]>('/admin/certificates/correction-requests?' + params),
	revoke: (id: string, reason: string) =>
		v4Request<null>(`/admin/certificates/${encodeURIComponent(id)}/revoke`, jsonRequest('POST', { reason })),
	reissue: (id: string, reason: string) =>
		v4Request<Certificate>(`/admin/certificates/${encodeURIComponent(id)}/reissue`, jsonRequest('POST', { reason }))
};
