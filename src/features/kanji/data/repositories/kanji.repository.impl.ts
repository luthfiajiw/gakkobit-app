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
} from '../../domain/entities/kanji.entity';
import type { KanjiAdminRepository, KanjiRepository } from '../../domain/repositories/kanji.repository';
import { KanjiSource } from '../sources/kanji.source';

export class KanjiRepositoryImpl implements KanjiRepository, KanjiAdminRepository {
	constructor(private readonly source: KanjiSource) {}

	list(query?: KanjiListQuery): Promise<PaginatedResult<KanjiSummary>> {
		return this.source.list(query);
	}

	listSets(level?: string): Promise<KanjiSet[]> {
		return this.source.listSets(level);
	}

	getDetail(id: string): Promise<KanjiDetail> {
		return this.source.getDetail(id);
	}

	listAdmin(query?: AdminKanjiListQuery): Promise<PaginatedResult<AdminKanjiSummary>> {
		return this.source.listAdmin(query);
	}

	getAdminDetail(id: string): Promise<AdminKanjiDetail> {
		return this.source.getAdminDetail(id);
	}

	updateAdmin(id: string, payload: UpdateKanjiPayload): Promise<AdminKanjiDetail> {
		return this.source.updateAdmin(id, payload);
	}

	listRadicals(): Promise<KanjiRadical[]> {
		return this.source.listRadicals();
	}

	updateRadical(id: number, payload: UpdateKanjiRadicalPayload): Promise<KanjiRadical> {
		return this.source.updateRadical(id, payload);
	}
}
