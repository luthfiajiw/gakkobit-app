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
		accentClass: 'border-primary/35 bg-primary/10 text-primary-ink'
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
		accentClass: 'border-dusk-peach bg-dusk-peach text-dusk-950'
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
		accentClass: 'border-border bg-secondary text-secondary-foreground'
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
		accentClass: 'border-dusk-400 bg-dusk-300 text-dusk-950'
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
		accentClass: 'border-dusk-500 bg-dusk-600 text-dusk-50'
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
		accentClass: 'border-border bg-accent text-accent-foreground'
	}
];

export function isBelajarModuleActive(module: BelajarModuleCard): boolean {
	return module.status === 'active' && Boolean(module.href);
}
