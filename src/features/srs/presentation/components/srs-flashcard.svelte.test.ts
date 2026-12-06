import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { SrsSessionCard } from '../../domain/entities/srs.entity';
import SrsFlashcard from './srs-flashcard.svelte';
import '../../../../routes/layout.css';

function makeCard(overrides: Partial<SrsSessionCard> = {}): SrsSessionCard {
	return {
		vocabulary_id: 'v-1',
		topic_id: 't-1',
		topic_title: 'Sekolah',
		level: 'N5',
		is_new: false,
		state: 2,
		kanji: '学校',
		hiragana: 'がっこう',
		furigana: [{ text: '学校', reading: 'がっこう' }],
		romaji: 'gakkou',
		translation: 'sekolah',
		example: { japanese: '学校へ行きます。', indonesian: 'Pergi ke sekolah.' },
		type: 'noun',
		due_at: '2026-12-05T10:00:00Z',
		preview_intervals: {
			again: { label: '1 mnt', seconds: 60 },
			hard: { label: '6 mnt', seconds: 360 },
			good: { label: '1 hari', seconds: 86400 },
			easy: { label: '4 hari', seconds: 345600 }
		},
		...overrides
	};
}

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

function renderCard(card: SrsSessionCard, revealed = false) {
	target = document.createElement('div');
	document.body.appendChild(target);
	const onReveal = vi.fn();
	const onPlayAudio = vi.fn();
	mounted = mount(SrsFlashcard, {
		target,
		props: {
			card,
			revealed,
			isPlayingAudio: false,
			onReveal,
			onPlayAudio
		}
	});
	flushSync();
	return { target, onReveal, onPlayAudio };
}

afterEach(() => {
	if (mounted) {
		unmount(mounted);
		mounted = null;
	}
	target?.remove();
	target = null;
});

describe('SrsFlashcard item_type dispatcher', () => {
	it('renders the vocabulary card when item_type is omitted', () => {
		const { target } = renderCard(makeCard());
		expect(target.querySelector('[data-srs-card-type="vocabulary"]')).not.toBeNull();
		expect(target.textContent).toContain('Apa bacaan dan arti kata ini?');
		expect(target.textContent).toContain('学校');
	});

	it('renders the vocabulary card when item_type is vocabulary', () => {
		const { target } = renderCard(makeCard({ item_type: 'vocabulary' }), true);
		expect(target.querySelector('[data-srs-card-type="vocabulary"]')).not.toBeNull();
		expect(target.textContent).toContain('sekolah');
		expect(target.textContent).toContain('Putar Audio');
	});

	it('dispatches to the kanji card using kanji_card payload and supports optional writing practice', () => {
		const { target } = renderCard(
			makeCard({
				item_type: 'kanji',
				item_id: 'k-water',
				kanji_card: {
					character: '水',
					meanings_id: ['air'],
					onyomi: ['スイ'],
					kunyomi: ['みず'],
					stroke_count: 4,
					radical: { id: 85, character: '水', name_id: 'air', stroke_count: 4 },
					stroke_data: {
						view_box: 109,
						strokes: [
							{
								index: 1,
								path: 'M52,15 L52,90',
								points: Array.from({ length: 32 }, (_, i) => ({ x: 52, y: 15 + (75 * i) / 31 }))
							}
						]
					},
					level: 'N5',
					examples: [
						{
							word: '水曜日',
							reading: 'すいようび',
							furigana: [{ text: '水曜日', reading: 'すいようび' }],
							meaning_id: 'hari Rabu'
						}
					]
				}
			}),
			true
		);
		expect(target.querySelector('[data-srs-card-type="kanji"]')).not.toBeNull();
		expect(target.textContent).toContain('水');
		expect(target.textContent).toContain('air');
		expect(target.textContent).toContain('スイ');
		expect(target.textContent).toContain('みず');
		expect(target.textContent).toContain('hari Rabu');

		const practiceBtn = Array.from(target.querySelectorAll('button')).find((btn) =>
			btn.textContent?.includes('Latihan Tulis')
		) as HTMLButtonElement;
		expect(practiceBtn).toBeDefined();
		practiceBtn.click();
		flushSync();
		expect(target.querySelector('[data-kanji-writing-practice]')).not.toBeNull();
	});

	it('dispatches to the grammar card using grammar_card cloze front and pattern/formula back', () => {
		const grammarCardPayload = makeCard({
			item_type: 'grammar',
			item_id: 'g-1',
			grammar_card: {
				pattern: '〜てもいい',
				meaning_short: 'Boleh melakukan ...',
				formula: ['KK bentuk て + もいい'],
				level: 'N5',
				topic_title: 'Izin & Larangan',
				cloze_sentence: 'ここで食べ（　　　）です。',
				example_japanese: 'ここで食べてもいいです。',
				example_furigana: [
					{ text: 'ここで' },
					{ text: '食', reading: 'た' },
					{ text: 'べてもいいです。' }
				],
				example_indonesian: 'Boleh makan di sini.'
			}
		});

		const front = renderCard(grammarCardPayload, false);
		expect(front.target.querySelector('[data-srs-card-type="grammar"]')).not.toBeNull();
		expect(front.target.querySelector('[data-grammar-cloze]')).not.toBeNull();
		expect(front.target.textContent).toContain('Boleh makan di sini.');
		unmount(mounted!);
		mounted = null;
		front.target.remove();

		const back = renderCard(grammarCardPayload, true);
		expect(back.target.textContent).toContain('〜てもいい');
		expect(back.target.textContent).toContain('Boleh melakukan ...');
		expect(back.target.textContent).toContain('KK bentuk て + もいい');
		expect(back.target.textContent).toContain('Putar Contoh Kalimat');
	});
});
