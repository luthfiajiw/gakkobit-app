import { loadReadingAdminEditor } from '$features/reading/presentation/server/reading-admin-loaders';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => loadReadingAdminEditor(params.id);
