import { describe, expect, it } from 'vitest';
import {
	buildJapaneseSpeechCacheKey,
	buildJapaneseSpeechSsml,
	escapeSsmlText,
	rateToSsmlProsody,
	resolveJapaneseSpeechText
} from './ssml';

describe('Japanese speech SSML and cache keys', () => {
	it('escapes XML special characters and strips invalid XML control chars', () => {
		expect(escapeSsmlText(`A & B <tag> "quote" 'apos'`)).toBe(
			'A &amp; B &lt;tag&gt; &quot;quote&quot; &apos;apos&apos;'
		);
		expect(escapeSsmlText('がっ\u0000こう\u0007')).toBe('がっこう');
	});

	it('builds SSML with voice name, prosody rate, and XML-escaped text', () => {
		expect(rateToSsmlProsody(1.0)).toBe('0%');
		expect(rateToSsmlProsody(0.8)).toBe('-20%');

		expect(buildJapaneseSpeechSsml('がっこう & <テスト>', 'ja-JP-NanamiNeural', 1.0)).toBe(
			'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ja-JP"><voice name="ja-JP-NanamiNeural"><prosody rate="0%">がっこう &amp; &lt;テスト&gt;</prosody></voice></speak>'
		);

		expect(buildJapaneseSpeechSsml('せんせい', 'ja-JP-KeitaNeural', 0.8)).toBe(
			'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ja-JP"><voice name="ja-JP-KeitaNeural"><prosody rate="-20%">せんせい</prosody></voice></speak>'
		);
	});

	it('resolves speech text from trimmed hiragana with kanji fallback', () => {
		expect(resolveJapaneseSpeechText({ hiragana: ' がっこう ', kanji: '学校' })).toBe('がっこう');
		expect(resolveJapaneseSpeechText({ hiragana: '   ', kanji: ' 学校 ' })).toBe('学校');
		expect(resolveJapaneseSpeechText({ hiragana: '', kanji: '' })).toBe('');
		expect(resolveJapaneseSpeechText({ hiragana: null, kanji: undefined })).toBe('');
	});

	it('produces distinct cache keys across voice, rate, and text combinations', () => {
		const k1 = buildJapaneseSpeechCacheKey('がっこう', 'ja-JP-NanamiNeural', 1.0);
		const k2 = buildJapaneseSpeechCacheKey('がっこう', 'ja-JP-KeitaNeural', 1.0);
		const k3 = buildJapaneseSpeechCacheKey('がっこう', 'ja-JP-NanamiNeural', 0.8);
		const k4 = buildJapaneseSpeechCacheKey('せんせい', 'ja-JP-NanamiNeural', 1.0);

		expect(new Set([k1, k2, k3, k4]).size).toBe(4);
	});
});
