import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import {
	getPricingDetailUseCase,
	getPricingPlansUseCase
} from '$dependencies/landing-page.dependency';
import { PricingNotFoundError } from '$features/landing-page/domain/entities/landing-pricing.entity';

export const load: PageServerLoad = async ({ params, locals }) => {
	const code = params.code;
	try {
		const [detail, pricingPlans] = await Promise.all([
			getPricingDetailUseCase.exec(code),
			getPricingPlansUseCase.exec().catch(() => [])
		]);
		return {
			user: locals.user ?? null,
			code,
			detail,
			pricingPlans
		};
	} catch (err) {
		if (err instanceof PricingNotFoundError) {
			throw error(404, err.message);
		}
		throw error(404, `Paket belajar level ${params.code} tidak ditemukan.`);
	}
};
