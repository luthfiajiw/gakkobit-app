import { loadReadingAdminList } from '$features/reading/presentation/server/reading-admin-loaders';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => loadReadingAdminList(event);
