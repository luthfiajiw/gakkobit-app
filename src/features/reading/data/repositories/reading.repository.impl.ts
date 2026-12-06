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
} from '../../domain/entities/reading.entity';
import type {
	ReadingAdminRepository,
	ReadingRepository
} from '../../domain/repositories/reading.repository';
import { ReadingSource } from '../sources/reading.source';

export class ReadingRepositoryImpl implements ReadingRepository, ReadingAdminRepository {
	constructor(private readonly source: ReadingSource) {}

	list(query?: ReadingListQuery): Promise<PaginatedResult<ReadingSummary>> {
		return this.source.list(query);
	}

	getDetail(id: string): Promise<ReadingDetail> {
		return this.source.getDetail(id);
	}

	listAdmin(query?: AdminReadingListQuery): Promise<PaginatedResult<AdminReadingSummary>> {
		return this.source.listAdmin(query);
	}

	getAdminDetail(id: string): Promise<AdminReadingDetail> {
		return this.source.getAdminDetail(id);
	}

	previewAdmin(payload: ReadingPreviewPayload): Promise<ReadingPreviewResult> {
		return this.source.previewAdmin(payload);
	}

	createAdmin(payload: ReadingPayload): Promise<AdminReadingDetail> {
		return this.source.createAdmin(payload);
	}

	updateAdmin(id: string, payload: ReadingPayload): Promise<AdminReadingDetail> {
		return this.source.updateAdmin(id, payload);
	}

	deleteAdmin(id: string): Promise<void> {
		return this.source.deleteAdmin(id);
	}
}
