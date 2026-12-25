import type { PaginatedResult } from '$lib/models/pagination.model';
import type {
	AdminReadingDetail,
	AdminReadingListQuery,
	AdminReadingSummary,
	ReadingDetail,
	ReadingListQuery,
	ReadingPayload,
	ReadingPreviewPayload,
	ReadingPreviewResult,
	ReadingSummary
} from '../entities/reading.entity';
import type { ReadingAdminRepository, ReadingRepository } from '../repositories/reading.repository';

export class ListReadingsUseCase {
	constructor(private readonly repository: ReadingRepository) {}
	exec(query?: ReadingListQuery): Promise<PaginatedResult<ReadingSummary>> {
		return this.repository.list(query);
	}
}

export class GetReadingDetailUseCase {
	constructor(private readonly repository: ReadingRepository) {}
	exec(id: string): Promise<ReadingDetail> {
		return this.repository.getDetail(id);
	}
}

export class ListReadingAdminUseCase {
	constructor(private readonly repository: ReadingAdminRepository) {}
	exec(query?: AdminReadingListQuery): Promise<PaginatedResult<AdminReadingSummary>> {
		return this.repository.listAdmin(query);
	}
}

export class GetReadingAdminDetailUseCase {
	constructor(private readonly repository: ReadingAdminRepository) {}
	exec(id: string): Promise<AdminReadingDetail> {
		return this.repository.getAdminDetail(id);
	}
}

export class PreviewReadingAdminUseCase {
	constructor(private readonly repository: ReadingAdminRepository) {}
	exec(payload: ReadingPreviewPayload): Promise<ReadingPreviewResult> {
		return this.repository.previewAdmin(payload);
	}
}

export class CreateReadingAdminUseCase {
	constructor(private readonly repository: ReadingAdminRepository) {}
	exec(payload: ReadingPayload): Promise<AdminReadingDetail> {
		return this.repository.createAdmin(payload);
	}
}

export class UpdateReadingAdminUseCase {
	constructor(private readonly repository: ReadingAdminRepository) {}
	exec(id: string, payload: ReadingPayload): Promise<AdminReadingDetail> {
		return this.repository.updateAdmin(id, payload);
	}
}

export class DeleteReadingAdminUseCase {
	constructor(private readonly repository: ReadingAdminRepository) {}
	exec(id: string): Promise<void> {
		return this.repository.deleteAdmin(id);
	}
}
