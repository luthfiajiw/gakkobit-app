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
import type { KanjiAdminRepository, KanjiRepository } from '../repositories/kanji.repository';

export class ListKanjiUseCase {
	constructor(private readonly repository: KanjiRepository) {}
	exec(query?: KanjiListQuery): Promise<PaginatedResult<KanjiSummary>> {
		return this.repository.list(query);
	}
}

export class ListKanjiSetsUseCase {
	constructor(private readonly repository: KanjiRepository) {}
	exec(level?: string): Promise<KanjiSet[]> {
		return this.repository.listSets(level);
	}
}

export class GetKanjiDetailUseCase {
	constructor(private readonly repository: KanjiRepository) {}
	exec(id: string): Promise<KanjiDetail> {
		return this.repository.getDetail(id);
	}
}

export class ListKanjiAdminUseCase {
	constructor(private readonly repository: KanjiAdminRepository) {}
	exec(query?: AdminKanjiListQuery): Promise<PaginatedResult<AdminKanjiSummary>> {
		return this.repository.listAdmin(query);
	}
}

export class GetKanjiAdminDetailUseCase {
	constructor(private readonly repository: KanjiAdminRepository) {}
	exec(id: string): Promise<AdminKanjiDetail> {
		return this.repository.getAdminDetail(id);
	}
}

export class UpdateKanjiAdminUseCase {
	constructor(private readonly repository: KanjiAdminRepository) {}
	exec(id: string, payload: UpdateKanjiPayload): Promise<AdminKanjiDetail> {
		return this.repository.updateAdmin(id, payload);
	}
}

export class ListKanjiAdminRadicalsUseCase {
	constructor(private readonly repository: KanjiAdminRepository) {}
	exec(): Promise<KanjiRadical[]> {
		return this.repository.listRadicals();
	}
}

export class UpdateKanjiAdminRadicalUseCase {
	constructor(private readonly repository: KanjiAdminRepository) {}
	exec(id: number, payload: UpdateKanjiRadicalPayload): Promise<KanjiRadical> {
		return this.repository.updateRadical(id, payload);
	}
}
