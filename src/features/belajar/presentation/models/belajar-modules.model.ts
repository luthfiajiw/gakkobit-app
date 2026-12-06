export type BelajarModuleId =
	| 'kotoba'
	| 'kanji'
	| 'bunpou'
	| 'dokkai'
	| 'choukai'
	| 'shadowing';

export type BelajarModuleStatus = 'active' | 'coming_soon';

export interface BelajarModuleCard {
	id: BelajarModuleId;
	title: string;
	japaneseTitle: string;
	categoryLabel: string;
	description: string;
	highlights: readonly string[];
	href: string | null;
	status: BelajarModuleStatus;
	statusLabel: string;
	ctaLabel: string;
	accentClass: string;
}

export const BELAJAR_MODULES: readonly BelajarModuleCard[] = [
	{
		id: 'kotoba',
		title: 'Kotoba',
		japaneseTitle: '言葉',
		categoryLabel: 'Kosakata',
		description:
			'Pelajari kosakata bahasa Jepang per level JLPT N5–N1 lengkap dengan furigana, contoh kalimat, audio, dan pengulangan berjarak (SRS).',
		highlights: ['Filter JLPT N5–N1', 'Furigana & Audio', 'Terintegrasi SRS'],
		href: '/kotoba',
		status: 'active',
		statusLabel: 'Tersedia',
		ctaLabel: 'Mulai Kotoba',
		accentClass:
			'border-kelp-200 bg-kelp-50 text-kelp-700 dark:border-kelp-800 dark:bg-kelp-950/50 dark:text-kelp-300'
	},
	{
		id: 'kanji',
		title: 'Kanji',
		japaneseTitle: '漢字',
		categoryLabel: 'Aksara Kanji',
		description:
			'Kuasai karakter kanji berdasarkan level JLPT dengan arti, bacaan on/kun, animasi urutan goresan, latihan menulis, dan review SRS.',
		highlights: ['Animasi goresan', 'Latihan menulis', 'Set SRS otomatis'],
		href: '/kanji',
		status: 'active',
		statusLabel: 'Tersedia',
		ctaLabel: 'Mulai Kanji',
		accentClass:
			'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
	},
	{
		id: 'bunpou',
		title: 'Bunpou',
		japaneseTitle: '文法',
		categoryLabel: 'Tata Bahasa',
		description:
			'Pahami pola kalimat bahasa Jepang beserta rumus koneksi, penjelasan mendalam, latihan susun kalimat, dan soal gaya JLPT.',
		highlights: ['Rumus koneksi', 'Susun kalimat & ★ JLPT', 'SRS pola kalimat'],
		href: '/bunpou',
		status: 'active',
		statusLabel: 'Tersedia',
		ctaLabel: 'Mulai Bunpou',
		accentClass:
			'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300'
	},
	{
		id: 'dokkai',
		title: 'Dokkai',
		japaneseTitle: '読解',
		categoryLabel: 'Membaca',
		description:
			'Latih pemahaman bacaan bahasa Jepang dengan furigana yang bisa diatur, popup arti per kata, audio kalimat, dan soal pemahaman.',
		highlights: ['Toggle furigana', 'Popup arti kata', 'Soal pemahaman'],
		href: '/dokkai',
		status: 'active',
		statusLabel: 'Tersedia',
		ctaLabel: 'Mulai Dokkai',
		accentClass:
			'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
	},
	{
		id: 'choukai',
		title: 'Choukai',
		japaneseTitle: '聴解',
		categoryLabel: 'Menyimak',
		description:
			'Asah kemampuan menyimak dalam mode latihan maupun simulasi ujian JLPT lengkap dengan naskah dialog dan pembahasan.',
		highlights: ['Mode latihan & simulasi', '6 tipe soal JLPT', 'Naskah & pembahasan'],
		href: '/choukai',
		status: 'active',
		statusLabel: 'Tersedia',
		ctaLabel: 'Mulai Choukai',
		accentClass:
			'border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300'
	},
	{
		id: 'shadowing',
		title: 'Shadowing',
		japaneseTitle: '発音',
		categoryLabel: 'Pelafalan',
		description:
			'Latih pelafalan dan intonasi bahasa Jepang secara langsung dengan perbandingan audio asli dan penilaian akurasi per kata.',
		highlights: ['Penilaian akurasi', 'Bandingkan audio asli', 'Kalimat lintas modul'],
		href: '/shadowing',
		status: 'active',
		statusLabel: 'Tersedia',
		ctaLabel: 'Mulai Shadowing',
		accentClass:
			'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
	}
];

export function isBelajarModuleActive(module: BelajarModuleCard): boolean {
	return module.status === 'active' && Boolean(module.href);
}
