import { resolveSafeRedirectPath } from '$features/auth/presentation/models/auth-redirect';
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user && locals.session) {
		const redirectPath = resolveSafeRedirectPath(url.searchParams.get('redirectTo'));
		redirect(303, redirectPath ?? (locals.user.role === 'Admin' ? '/admin' : '/dashboard'));
	}
};
