import type {
	AvailableCertificateCourse,
	Certificate,
	CertificateCorrection,
	CertificateEligibility,
	CertificateInput,
	CertificateVerification
} from '../entities/certificate.entity';

export interface CertificateRepository {
	list(): Promise<Certificate[]>;
	available(): Promise<AvailableCertificateCourse[]>;
	get(id: string): Promise<Certificate>;
	eligibility(courseId: string): Promise<CertificateEligibility>;
	issue(input: CertificateInput): Promise<Certificate>;
	retry(id: string): Promise<Certificate>;
	correct(id: string, recipientName: string): Promise<string>;
	verify(code: string): Promise<CertificateVerification>;
	preview(input: CertificateInput): Promise<Blob>;
}

export interface CertificateAdminRepository {
	list(params: URLSearchParams): Promise<{ items: Certificate[]; total: number }>;
	corrections(params: URLSearchParams): Promise<CertificateCorrection[]>;
	revoke(id: string, reason: string): Promise<null>;
	reissue(id: string, reason: string): Promise<Certificate>;
}
