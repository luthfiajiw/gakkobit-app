import { resolve } from '$app/paths';

export async function signOutClient(): Promise<boolean> {
	try {
		const response = await fetch('/api/auth/signout', { method: 'POST' });
		if (!response.ok) return false;

		// The auth cookie has already been removed by the response. A client-side
		// navigation can re-run the still-mounted protected layout without a user
		// before it is destroyed. Replace the document so the signed-out state only
		// ever renders the public route.
		window.location.replace(resolve('/signin'));
		return true;
	} catch {
		return false;
	}
}
