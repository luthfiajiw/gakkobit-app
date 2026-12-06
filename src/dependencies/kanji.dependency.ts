import { requestFetch } from '#request-fetch';
import { KanjiSource } from '$features/kanji/data/sources/kanji.source';
import { KanjiRepositoryImpl } from '$features/kanji/data/repositories/kanji.repository.impl';
import type {
	KanjiAdminRepository,
	KanjiRepository
} from '$features/kanji/domain/repositories/kanji.repository';

const repository = new KanjiRepositoryImpl(new KanjiSource(requestFetch));

export const kanjiRepository: KanjiRepository = repository;
export const kanjiAdminRepository: KanjiAdminRepository = repository;
