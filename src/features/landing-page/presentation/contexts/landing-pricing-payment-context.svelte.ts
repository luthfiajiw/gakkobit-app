import { browser } from '$app/environment';
import { createContext } from 'svelte';
import type { PricingDetail } from '../../domain/entities/landing-pricing.entity';

export interface LandingPricingPaymentSelection {
	selectedPackage: PricingDetail | null;
}

export interface LandingPricingPaymentContext extends Readonly<LandingPricingPaymentSelection> {
	setPackage: (detail: PricingDetail) => void;
	clearPackage: () => void;
}

const STORAGE_KEY_PREFIX = 'pricing-payment-selection:';

function getStorageKey(code: string): string {
	return `${STORAGE_KEY_PREFIX}${code.toLowerCase()}`;
}

export function createLandingPricingPaymentState(
	getCode: () => string | null | undefined
): LandingPricingPaymentContext {
	const selection = $state<LandingPricingPaymentSelection>({
		selectedPackage: null
	});

	function clearSelection(): void {
		selection.selectedPackage = null;
	}

	function restoreSelection(code: string): void {
		const normalizedCode = code.toLowerCase();
		if (selection.selectedPackage?.code.toLowerCase() === normalizedCode) {
			return;
		}

		try {
			const serialized = sessionStorage.getItem(getStorageKey(normalizedCode));
			if (!serialized) {
				clearSelection();
				return;
			}

			const stored = JSON.parse(serialized) as Partial<PricingDetail>;
			if (!stored || stored.code?.toLowerCase() !== normalizedCode) {
				sessionStorage.removeItem(getStorageKey(normalizedCode));
				clearSelection();
				return;
			}

			selection.selectedPackage = stored as PricingDetail;
		} catch {
			clearSelection();
		}
	}

	function persistSelection(detail: PricingDetail | null): void {
		if (!browser) return;

		try {
			if (detail) {
				sessionStorage.setItem(getStorageKey(detail.code), JSON.stringify(detail));
			} else {
				const code = getCode();
				if (code) sessionStorage.removeItem(getStorageKey(code));
			}
		} catch {
			// Context remains usable when storage is unavailable or full.
		}
	}

	const initialCode = getCode();
	if (browser && initialCode) {
		restoreSelection(initialCode);
	}

	$effect(() => {
		const code = getCode();
		if (browser && code) {
			restoreSelection(code);
		}
	});

	return {
		get selectedPackage() {
			return selection.selectedPackage;
		},
		setPackage(detail: PricingDetail) {
			selection.selectedPackage = detail;
			persistSelection(detail);
		},
		clearPackage() {
			clearSelection();
			persistSelection(null);
		}
	};
}

export const [getLandingPricingPaymentContext, setLandingPricingPaymentContext] =
	createContext<LandingPricingPaymentContext>();

export function tryGetLandingPricingPaymentContext(): LandingPricingPaymentContext | null {
	try {
		return getLandingPricingPaymentContext();
	} catch {
		return null;
	}
}
