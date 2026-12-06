import { loadGrammarAdminPointEditor } from '$features/grammar/presentation/server/grammar-admin-loaders';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => loadGrammarAdminPointEditor(params.id);
