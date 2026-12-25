import type {
	AvailableCertificateCourse,
	Certificate,
	CertificateCorrection,
	CertificateEligibility,
	CertificateInput,
	CertificateVerification
} from '../entities/certificate.entity';
import type {
	CertificateAdminRepository,
	CertificateRepository
} from '../repositories/certificate.repository';

export class GetCertificatesUseCase {
	constructor(private readonly repository: CertificateRepository) {}
	exec(): Promise<Certificate[]> {
		return this.repository.list();
	}
}

export class GetAvailableCertificatesUseCase {
	constructor(private readonly repository: CertificateRepository) {}
	exec(): Promise<AvailableCertificateCourse[]> {
		return this.repository.available();
	}
}

export class GetCertificateDetailUseCase {
	constructor(private readonly repository: CertificateRepository) {}
	exec(id: string): Promise<Certificate> {
		return this.repository.get(id);
	}
}

export class GetCertificateEligibilityUseCase {
	constructor(private readonly repository: CertificateRepository) {}
	exec(courseId: string): Promise<CertificateEligibility> {
		return this.repository.eligibility(courseId);
	}
}

export class IssueCertificateUseCase {
	constructor(private readonly repository: CertificateRepository) {}
	exec(input: CertificateInput): Promise<Certificate> {
		return this.repository.issue(input);
	}
}

export class RetryCertificateUseCase {
	constructor(private readonly repository: CertificateRepository) {}
	exec(id: string): Promise<Certificate> {
		return this.repository.retry(id);
	}
}

export class RequestCertificateCorrectionUseCase {
	constructor(private readonly repository: CertificateRepository) {}
	exec(id: string, recipientName: string): Promise<string> {
		return this.repository.correct(id, recipientName);
	}
}

export class VerifyCertificateUseCase {
	constructor(private readonly repository: CertificateRepository) {}
	exec(code: string): Promise<CertificateVerification> {
		return this.repository.verify(code);
	}
}

export class PreviewCertificateUseCase {
	constructor(private readonly repository: CertificateRepository) {}
	exec(input: CertificateInput): Promise<Blob> {
		return this.repository.preview(input);
	}
}

export class GetCertificateAdminListUseCase {
	constructor(private readonly repository: CertificateAdminRepository) {}
	exec(params: URLSearchParams): Promise<{ items: Certificate[]; total: number }> {
		return this.repository.list(params);
	}
}

export class GetCertificateAdminCorrectionsUseCase {
	constructor(private readonly repository: CertificateAdminRepository) {}
	exec(params: URLSearchParams): Promise<CertificateCorrection[]> {
		return this.repository.corrections(params);
	}
}

export class RevokeCertificateAdminUseCase {
	constructor(private readonly repository: CertificateAdminRepository) {}
	exec(id: string, reason: string): Promise<null> {
		return this.repository.revoke(id, reason);
	}
}

export class ReissueCertificateAdminUseCase {
	constructor(private readonly repository: CertificateAdminRepository) {}
	exec(id: string, reason: string): Promise<Certificate> {
		return this.repository.reissue(id, reason);
	}
}
