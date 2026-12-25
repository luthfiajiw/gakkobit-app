import {
	getSrsSessionUseCase,
	getSrsSummaryUseCase
} from '$dependencies/srs.dependency';
import type { SrsSession, SrsSummary } from '$features/srs/domain/entities/srs.entity';
import type { PageServerLoad } from './$types';

const emptySession: SrsSession = {
	cards: [],
	due_remaining: 0,
	new_remaining: 0,
	session_total: 0
};

export const load: PageServerLoad = async () => {
	let session: SrsSession = emptySession;
	let summary: SrsSummary | null = null;
	let loadError: string | null = null;

	const [sessionResult, summaryResult] = await Promise.allSettled([
		getSrsSessionUseCase.exec(),
		getSrsSummaryUseCase.exec()
	]);

	if (sessionResult.status === 'fulfilled') {
		session = sessionResult.value;
	} else {
		loadError = 'Gagal memuat sesi review. Silakan muat ulang halaman.';
	}

	if (summaryResult.status === 'fulfilled') {
		summary = summaryResult.value;
	}

	return {
		session,
		summary,
		loadError
	};
};
