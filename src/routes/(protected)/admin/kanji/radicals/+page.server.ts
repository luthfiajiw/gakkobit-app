import { loadKanjiAdminRadicals } from '$features/kanji/presentation/server/kanji-admin-loaders';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => loadKanjiAdminRadicals();
