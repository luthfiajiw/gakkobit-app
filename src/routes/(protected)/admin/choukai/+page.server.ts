import { loadListeningAdminList } from '$features/listening/presentation/server/listening-admin-loaders';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => loadListeningAdminList(event);
