import {
	kotobaTypes,
	type KotobaType,
	type KotobaVocabulary
} from '$features/kotoba/domain/entities/kotoba.entity';

export const kotobaSortValues = ['default', 'romaji', 'translation'] as const;
export type KotobaSortOption = (typeof kotobaSortValues)[number];

export const kotobaSortOptions: { value: KotobaSortOption; label: string }[] = [
	{ value: 'default', label: 'Default' },
	{ value: 'romaji', label: 'Romaji A–Z' },
	{ value: 'translation', label: 'Arti A–Z' }
];

export interface KotobaVocabularyQuery {
	type: KotobaType | 'Semua';
	search: string;
	sort: KotobaSortOption;
}

export const kotobaTypeBadgeClasses: Record<KotobaType, string> = {
	noun: 'border-border bg-secondary text-secondary-foreground',
	verb: 'border-primary/35 bg-primary/10 text-primary-ink',
	adjective: 'border-clay bg-clay text-dusk-950',
	adverb: 'border-dusk-400 bg-dusk-300 text-dusk-950',
	question_word: 'border-dusk-500 bg-dusk-600 text-dusk-50',
	family_member: 'border-border bg-accent text-accent-foreground',
	counter: 'border-primary bg-primary text-primary-foreground',
	day_date_month: 'border-dusk-400 bg-dusk-400 text-dusk-950',
	other: 'border-border bg-background text-muted-foreground'
};

export function filterKotobaVocabulary(
	vocabulary: KotobaVocabulary[],
	{ type, search, sort }: KotobaVocabularyQuery
): KotobaVocabulary[] {
	const query = search.trim().toLocaleLowerCase('id');
	return vocabulary
		.filter((word) => type === 'Semua' || word.type === type)
		.filter((word) =>
			!query
				? true
				: [
						word.kanji,
						word.hiragana,
						word.romaji,
						word.translation,
						word.example.japanese,
						word.example.indonesian
					].some((value) => value.toLocaleLowerCase('id').includes(query))
		)
		.sort((a, b) => {
			if (sort === 'romaji') return a.romaji.localeCompare(b.romaji, 'id');
			if (sort === 'translation') return a.translation.localeCompare(b.translation, 'id');
			return 0;
		});
}

export function parseKotobaVocabularyQuery(searchParams: URLSearchParams): KotobaVocabularyQuery {
	const rawType = searchParams.get('type');
	const type =
		rawType && (kotobaTypes as readonly string[]).includes(rawType)
			? (rawType as KotobaType)
			: 'Semua';
	const search = searchParams.get('q') ?? '';
	const rawSort = searchParams.get('sort');
	const sort =
		rawSort && (kotobaSortValues as readonly string[]).includes(rawSort)
			? (rawSort as KotobaSortOption)
			: 'default';
	return { type, search, sort };
}

export function buildKotobaPlaySearch({ type, search, sort }: KotobaVocabularyQuery): string {
	const params = new URLSearchParams();
	if (type !== 'Semua') params.set('type', type);
	if (search.trim()) params.set('q', search.trim());
	if (sort !== 'default') params.set('sort', sort);
	const encoded = params.toString();
	return encoded ? `?${encoded}` : '';
}
