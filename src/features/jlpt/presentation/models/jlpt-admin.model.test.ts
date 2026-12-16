import { describe, expect, it } from 'vitest';
import {
	ensureValidMondaiForLevelSection,
	getExpectedOptionCount,
	normalizeAudioPauseSec,
	normalizeOptionsForMondai,
	sanitizeScriptTurns,
	toOptionInputs
} from './jlpt-admin.model';

describe('jlpt-admin.model', () => {
	it('omits index field from toOptionInputs for strict backend JSON decoding', () => {
		const inputs = toOptionInputs([
			{ index: 0, label: '  にほんご  ', voice: 'ja-JP-NanamiNeural' }
		]);
		expect(inputs).toHaveLength(1);
		expect('index' in inputs[0]).toBe(false);
		expect(inputs[0].label).toBe('にほんご');
	});

	it('enforces 3 options for sokuji_outou and 4 for other mondai types', () => {
		expect(getExpectedOptionCount('sokuji_outou')).toBe(3);
		expect(getExpectedOptionCount('kanji_yomi')).toBe(4);
		expect(getExpectedOptionCount('narabekae')).toBe(4);

		const sokujiOpts = normalizeOptionsForMondai('sokuji_outou', [
			{ index: 0, label: 'A' },
			{ index: 1, label: 'B' },
			{ index: 2, label: 'C' },
			{ index: 3, label: 'D' }
		]);
		expect(sokujiOpts).toHaveLength(3);
		expect(sokujiOpts.map((o) => o.label)).toEqual(['A', 'B', 'C']);

		const regularOpts = normalizeOptionsForMondai('kanji_yomi', [{ index: 0, label: 'A' }]);
		expect(regularOpts).toHaveLength(4);
	});

	it('validates mondai compatibility per level and section', () => {
		// gokeisei is N2 only
		expect(ensureValidMondaiForLevelSection('N2', 'moji_goi', 'gokeisei')).toBe('gokeisei');
		expect(ensureValidMondaiForLevelSection('N5', 'moji_goi', 'gokeisei')).toBe('kanji_yomi');

		// hatsuwa_hyougen is N3-N5 only
		expect(ensureValidMondaiForLevelSection('N4', 'choukai', 'hatsuwa_hyougen')).toBe(
			'hatsuwa_hyougen'
		);
		expect(ensureValidMondaiForLevelSection('N1', 'choukai', 'hatsuwa_hyougen')).toBe(
			'kadai_rikai'
		);
	});

	it('clamps audio pause seconds and sanitizes script turns', () => {
		expect(normalizeAudioPauseSec(undefined)).toBe(10);
		expect(normalizeAudioPauseSec(0)).toBe(10);
		expect(normalizeAudioPauseSec(120)).toBe(60);
		expect(normalizeAudioPauseSec(15)).toBe(15);

		const turns = sanitizeScriptTurns([
			{ speaker: ' ', voice: '', text: '  こんにちは ', furigana: [], pause_ms: 9000 },
			{ speaker: 'A', voice: 'ja-JP-KeitaNeural', text: '   ', furigana: [], pause_ms: 500 }
		]);
		expect(turns).toHaveLength(1);
		expect(turns[0].speaker).toBe('ナレーター');
		expect(turns[0].text).toBe('こんにちは');
		expect(turns[0].pause_ms).toBe(5000);
	});
});
