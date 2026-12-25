import { requestFetch } from '#request-fetch';
import { CertificateAdminRepositoryImpl } from '$features/certificate/data/repositories/certificate-admin.repository.impl';
import { CertificateRepositoryImpl } from '$features/certificate/data/repositories/certificate.repository.impl';
import {
	GetAvailableCertificatesUseCase,
	GetCertificateAdminCorrectionsUseCase,
	GetCertificateAdminListUseCase,
	GetCertificateDetailUseCase,
	GetCertificateEligibilityUseCase,
	GetCertificatesUseCase,
	IssueCertificateUseCase,
	PreviewCertificateUseCase,
	ReissueCertificateAdminUseCase,
	RequestCertificateCorrectionUseCase,
	RetryCertificateUseCase,
	RevokeCertificateAdminUseCase,
	VerifyCertificateUseCase
} from '$features/certificate/domain/usecases/certificate.usecase';

const certificateRepository = new CertificateRepositoryImpl(requestFetch);
const certificateAdminRepository = new CertificateAdminRepositoryImpl(requestFetch);

export const getCertificatesUseCase = new GetCertificatesUseCase(certificateRepository);
export const getAvailableCertificatesUseCase = new GetAvailableCertificatesUseCase(
	certificateRepository
);
export const getCertificateDetailUseCase = new GetCertificateDetailUseCase(certificateRepository);
export const getCertificateEligibilityUseCase = new GetCertificateEligibilityUseCase(
	certificateRepository
);
export const issueCertificateUseCase = new IssueCertificateUseCase(certificateRepository);
export const retryCertificateUseCase = new RetryCertificateUseCase(certificateRepository);
export const requestCertificateCorrectionUseCase = new RequestCertificateCorrectionUseCase(
	certificateRepository
);
export const verifyCertificateUseCase = new VerifyCertificateUseCase(certificateRepository);
export const previewCertificateUseCase = new PreviewCertificateUseCase(certificateRepository);

export const getCertificateAdminListUseCase = new GetCertificateAdminListUseCase(
	certificateAdminRepository
);
export const getCertificateAdminCorrectionsUseCase = new GetCertificateAdminCorrectionsUseCase(
	certificateAdminRepository
);
export const revokeCertificateAdminUseCase = new RevokeCertificateAdminUseCase(
	certificateAdminRepository
);
export const reissueCertificateAdminUseCase = new ReissueCertificateAdminUseCase(
	certificateAdminRepository
);
