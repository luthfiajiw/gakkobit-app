import { resolve } from '$app/paths';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import {
	getPricingDetailUseCase,
	getPricingPlansUseCase
} from '$dependencies/landing-page.dependency';
import { PricingNotFoundError } from '$features/landing-page/domain/entities/landing-pricing.entity';

export const load: PageServerLoad = async ({ params, locals }) => {
	const code = params.code;
	const [detail, pricingPlans] = await Promise.all([
		getPricingDetailUseCase.exec(code),
		getPricingPlansUseCase.exec().catch(() => [])
	]).catch((err) => {
		if (err instanceof PricingNotFoundError) {
			throw error(404, err.message);
		}
		throw error(404, `Paket belajar level ${code} tidak ditemukan.`);
	});

	if (detail.price === 0) redirect(303, resolve(locals.user ? '/courses' : '/register'));

	return { user: locals.user ?? null, code, detail, pricingPlans };
};
