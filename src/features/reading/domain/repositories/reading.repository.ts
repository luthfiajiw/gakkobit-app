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

export interface ReadingRepository {
	list(query?: ReadingListQuery): Promise<PaginatedResult<ReadingSummary>>;
	getDetail(id: string): Promise<ReadingDetail>;
}

export interface ReadingAdminRepository {
	listAdmin(query?: AdminReadingListQuery): Promise<PaginatedResult<AdminReadingSummary>>;
	getAdminDetail(id: string): Promise<AdminReadingDetail>;
	previewAdmin(payload: ReadingPreviewPayload): Promise<ReadingPreviewResult>;
	createAdmin(payload: ReadingPayload): Promise<AdminReadingDetail>;
	updateAdmin(id: string, payload: ReadingPayload): Promise<AdminReadingDetail>;
	deleteAdmin(id: string): Promise<void>;
}
