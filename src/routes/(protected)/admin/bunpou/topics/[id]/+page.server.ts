import { loadGrammarAdminTopicEditor } from '$features/grammar/presentation/server/grammar-admin-loaders';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => loadGrammarAdminTopicEditor(params.id);
