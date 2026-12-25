export type CertificateStatus = 'generating' | 'issued' | 'failed' | 'revoked' | 'superseded';

export interface Certificate {
	id: string;
	course_id: string;
	certificate_code: string;
	recipient_name: string;
	course_title: string;
	course_level: string;
	assessment_passed: boolean | null;
	completed_at: string;
	issued_at: string | null;
	status: CertificateStatus;
}
export interface CertificateEligibility {
	eligible: boolean;
	course_title: string;
	status: CertificateStatus | 'locked' | 'available';
	certificate_id: string | null;
}
export interface AvailableCertificateCourse {
	course_id: string;
	course_title: string;
	completed_at: string;
}
export interface CertificateVerification {
	status: 'issued' | 'revoked' | 'superseded';
	valid: boolean;
	certificate_code: string;
	issuer: string;
	recipient_name?: string;
	course_title?: string;
	course_level?: string;
	assessment_passed?: boolean;
	completed_at?: string;
	issued_at?: string;
}
export interface CertificateInput {
	course_id: string;
	recipient_name: string;
	name_confirmed: boolean;
	verification_consent: boolean;
}
export interface CertificateCorrection {
	id: string;
	certificate_id: string;
	requested_name: string;
	status: 'pending' | 'approved' | 'rejected';
	created_at: string;
}
