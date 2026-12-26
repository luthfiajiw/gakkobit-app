import { describe, expect, it, vi } from 'vitest';
import { PricingNotFoundError } from '$features/landing-page/domain/entities/landing-pricing.entity';

const mock = vi.hoisted(() => ({
	getPricingDetail: vi.fn(),
	getPricingPlans: vi.fn()
}));

vi.mock('$dependencies/landing-page.dependency', () => ({
	getPricingDetailUseCase: { exec: mock.getPricingDetail },
	getPricingPlansUseCase: { exec: mock.getPricingPlans }
}));

import { load } from './+page.server';

describe('pricing/[code]/payment/+page.server', () => {
	it('throws 404 when level is inactive or not found', async () => {
		mock.getPricingDetail.mockRejectedValue(new PricingNotFoundError('n4'));
		mock.getPricingPlans.mockResolvedValue([]);

		await expect(
			load({
				params: { code: 'n4' },
				locals: { user: null }
			} as never)
		).rejects.toMatchObject({
			status: 404,
			body: { message: 'Paket belajar level n4 tidak ditemukan.' }
		});
	});

	it.each([
		{ user: null, location: '/register' },
		{ user: { id: 'student' }, location: '/courses' }
	])('skips checkout for a free package and redirects to $location', async ({ user, location }) => {
		mock.getPricingDetail.mockResolvedValue({ price: 0 });
		mock.getPricingPlans.mockResolvedValue([]);

		await expect(load({ params: { code: 'n5' }, locals: { user } } as never)).rejects.toMatchObject(
			{
				status: 303,
				location
			}
		);
	});

	it('returns detail and active pricingPlans when level is active', async () => {
		const detail = {
			id: '1',
			code: 'N5',
			name: 'JLPT N5',
			price: 49000,
			points: [],
			order_index: 0,
			total_modules: 0,
			total_lessons: 0,
			modules: []
		};
		const plans = [
			{ id: '1', code: 'N5', name: 'JLPT N5', price: 49000, points: [], order_index: 0 }
		];
		mock.getPricingDetail.mockResolvedValue(detail);
		mock.getPricingPlans.mockResolvedValue(plans);

		const result = await load({
			params: { code: 'n5' },
			locals: { user: null }
		} as never);

		expect(result).toEqual({
			user: null,
			code: 'n5',
			detail,
			pricingPlans: plans
		});
	});
});
