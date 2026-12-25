import { createContext } from 'svelte';
import type { SrsSummary } from '../../domain/entities/srs.entity';

export interface SrsSummaryContext {
	readonly summary: SrsSummary | null;
	readonly dueCount: number;
	setSummary: (summary: SrsSummary | null) => void;
	decrementDue: (amount?: number) => void;
	refresh: () => Promise<void>;
}

export function createSrsSummaryState(
	getInitialSummary: () => SrsSummary | null,
	fetchSummary: () => Promise<SrsSummary>
): SrsSummaryContext {
	let summary = $derived<SrsSummary | null>(getInitialSummary());
	let refreshVersion = 0;

	return {
		get summary() {
			return summary;
		},
		get dueCount() {
			return summary?.due_count ?? 0;
		},
		setSummary(next) {
			refreshVersion += 1;
			summary = next;
		},
		decrementDue(amount = 1) {
			if (!summary) return;
			refreshVersion += 1;
			summary = {
				...summary,
				due_count: Math.max(0, summary.due_count - amount)
			};
		},
		async refresh() {
			const version = ++refreshVersion;
			try {
				const latest = await fetchSummary();
				if (version === refreshVersion) {
					summary = latest;
				}
			} catch {
				// Keep current cached summary when background refresh fails.
			}
		}
	};
}

export const [getSrsSummaryContext, setSrsSummaryContext] = createContext<SrsSummaryContext>();

export function tryGetSrsSummaryContext(): SrsSummaryContext | null {
	try {
		return getSrsSummaryContext();
	} catch {
		return null;
	}
}
