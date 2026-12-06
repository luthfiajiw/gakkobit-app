import type { PaginatedResult } from '$lib/models/pagination.model';
import type {
	AdminKanjiDetail,
	AdminKanjiListQuery,
	AdminKanjiSummary,
	KanjiDetail,
	KanjiListQuery,
	KanjiRadical,
	KanjiSet,
	KanjiSummary,
	UpdateKanjiPayload,
	UpdateKanjiRadicalPayload
} from '../entities/kanji.entity';

export interface KanjiRepository {
	list(query?: KanjiListQuery): Promise<PaginatedResult<KanjiSummary>>;
	listSets(level?: string): Promise<KanjiSet[]>;
	getDetail(id: string): Promise<KanjiDetail>;
}

export interface KanjiAdminRepository {
	listAdmin(query?: AdminKanjiListQuery): Promise<PaginatedResult<AdminKanjiSummary>>;
	getAdminDetail(id: string): Promise<AdminKanjiDetail>;
	updateAdmin(id: string, payload: UpdateKanjiPayload): Promise<AdminKanjiDetail>;
	listRadicals(): Promise<KanjiRadical[]>;
	updateRadical(id: number, payload: UpdateKanjiRadicalPayload): Promise<KanjiRadical>;
}
