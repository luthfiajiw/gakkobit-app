import { loadJlptAdminPackageBuilder } from '$features/jlpt/presentation/server/jlpt-admin-loaders';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => loadJlptAdminPackageBuilder(params.id);
