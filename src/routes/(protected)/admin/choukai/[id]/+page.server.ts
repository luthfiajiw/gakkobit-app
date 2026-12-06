import { loadListeningAdminEditor } from '$features/listening/presentation/server/listening-admin-loaders';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => loadListeningAdminEditor(params.id);
