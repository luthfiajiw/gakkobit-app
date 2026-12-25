import type { PaginatedResult, PaginationQueryOptions } from '$lib/models/pagination.model';
import type {
	KotobaMediaKind,
	KotobaMediaRecord,
	KotobaTopicInput,
	KotobaTopicRecord
} from '../entities/kotoba-api.entity';
import type { KotobaRepository } from '../repositories/kotoba.repository';

export class ListKotobaTopicsUseCase {
	constructor(private readonly repository: KotobaRepository) {}
	exec(admin: boolean): Promise<KotobaTopicRecord[]> {
		return this.repository.list(admin);
	}
}

export class ListKotobaTopicsPaginatedUseCase {
	constructor(private readonly repository: KotobaRepository) {}
	exec(
		admin: boolean,
		options?: PaginationQueryOptions & {
			level?: string;
			category?: string;
			status?: string;
			sort?: string;
		}
	): Promise<PaginatedResult<KotobaTopicRecord>> {
		return this.repository.listPaginated(admin, options);
	}
}

export class GetKotobaTopicDetailUseCase {
	constructor(private readonly repository: KotobaRepository) {}
	exec(id: string, admin: boolean): Promise<KotobaTopicRecord> {
		return this.repository.detail(id, admin);
	}
}

export class SaveKotobaTopicUseCase {
	constructor(private readonly repository: KotobaRepository) {}
	exec(id: string | null, input: KotobaTopicInput): Promise<KotobaTopicRecord> {
		return this.repository.save(id, input);
	}
}

export class DeleteKotobaTopicUseCase {
	constructor(private readonly repository: KotobaRepository) {}
	exec(id: string): Promise<void> {
		return this.repository.remove(id);
	}
}

export class UploadKotobaMediaUseCase {
	constructor(private readonly repository: KotobaRepository) {}
	exec(kind: KotobaMediaKind, file: File): Promise<KotobaMediaRecord> {
		return this.repository.upload(kind, file);
	}
}
