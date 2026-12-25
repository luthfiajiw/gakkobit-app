import type { PaginatedResult } from '$lib/models/pagination.model';
import type {
	AdminGrammarPointDetail,
	AdminGrammarPointListQuery,
	AdminGrammarPointSummary,
	AdminGrammarTopic,
	AdminGrammarTopicListQuery,
	GrammarPointDetail,
	GrammarPointListQuery,
	GrammarPointPayload,
	GrammarPointSummary,
	GrammarTopicDetail,
	GrammarTopicListQuery,
	GrammarTopicPayload,
	GrammarTopicSummary
} from '../entities/grammar.entity';
import type { GrammarAdminRepository, GrammarRepository } from '../repositories/grammar.repository';

export class ListGrammarTopicsUseCase {
	constructor(private readonly repository: GrammarRepository) {}
	exec(query?: GrammarTopicListQuery): Promise<GrammarTopicSummary[]> {
		return this.repository.listTopics(query);
	}
}

export class GetGrammarTopicDetailUseCase {
	constructor(private readonly repository: GrammarRepository) {}
	exec(id: string): Promise<GrammarTopicDetail> {
		return this.repository.getTopicDetail(id);
	}
}

export class ListGrammarPointsUseCase {
	constructor(private readonly repository: GrammarRepository) {}
	exec(query?: GrammarPointListQuery): Promise<PaginatedResult<GrammarPointSummary>> {
		return this.repository.listPoints(query);
	}
}

export class GetGrammarPointDetailUseCase {
	constructor(private readonly repository: GrammarRepository) {}
	exec(id: string): Promise<GrammarPointDetail> {
		return this.repository.getPointDetail(id);
	}
}

export class ListGrammarAdminTopicsUseCase {
	constructor(private readonly repository: GrammarAdminRepository) {}
	exec(query?: AdminGrammarTopicListQuery): Promise<PaginatedResult<AdminGrammarTopic>> {
		return this.repository.listAdminTopics(query);
	}
}

export class GetGrammarAdminTopicUseCase {
	constructor(private readonly repository: GrammarAdminRepository) {}
	exec(id: string): Promise<AdminGrammarTopic> {
		return this.repository.getAdminTopic(id);
	}
}

export class CreateGrammarAdminTopicUseCase {
	constructor(private readonly repository: GrammarAdminRepository) {}
	exec(payload: GrammarTopicPayload): Promise<AdminGrammarTopic> {
		return this.repository.createAdminTopic(payload);
	}
}

export class UpdateGrammarAdminTopicUseCase {
	constructor(private readonly repository: GrammarAdminRepository) {}
	exec(id: string, payload: GrammarTopicPayload): Promise<AdminGrammarTopic> {
		return this.repository.updateAdminTopic(id, payload);
	}
}

export class DeleteGrammarAdminTopicUseCase {
	constructor(private readonly repository: GrammarAdminRepository) {}
	exec(id: string): Promise<void> {
		return this.repository.deleteAdminTopic(id);
	}
}

export class ListGrammarAdminPointsUseCase {
	constructor(private readonly repository: GrammarAdminRepository) {}
	exec(query?: AdminGrammarPointListQuery): Promise<PaginatedResult<AdminGrammarPointSummary>> {
		return this.repository.listAdminPoints(query);
	}
}

export class GetGrammarAdminPointUseCase {
	constructor(private readonly repository: GrammarAdminRepository) {}
	exec(id: string): Promise<AdminGrammarPointDetail> {
		return this.repository.getAdminPoint(id);
	}
}

export class CreateGrammarAdminPointUseCase {
	constructor(private readonly repository: GrammarAdminRepository) {}
	exec(payload: GrammarPointPayload): Promise<AdminGrammarPointDetail> {
		return this.repository.createAdminPoint(payload);
	}
}

export class UpdateGrammarAdminPointUseCase {
	constructor(private readonly repository: GrammarAdminRepository) {}
	exec(id: string, payload: GrammarPointPayload): Promise<AdminGrammarPointDetail> {
		return this.repository.updateAdminPoint(id, payload);
	}
}

export class DeleteGrammarAdminPointUseCase {
	constructor(private readonly repository: GrammarAdminRepository) {}
	exec(id: string): Promise<void> {
		return this.repository.deleteAdminPoint(id);
	}
}
