import { createContext } from 'svelte';
import type { SrsSummary } from '../../domain/entities/srs.entity';

export interface SrsSummaryContext {
	readonly summary: SrsSummary | null;
	readonly dueCount: number;
	setSummary: (summary: SrsSummary | null) => void;
	decrementDue: (amount?: number) => void;
	refresh: () => Promise<void>;
}

export const [getSrsSummaryContext, setSrsSummaryContext] = createContext<SrsSummaryContext>();

export function tryGetSrsSummaryContext(): SrsSummaryContext | null {
	try {
		return getSrsSummaryContext();
	} catch {
		return null;
	}
}
