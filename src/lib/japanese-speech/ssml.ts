import type { JapaneseSpeechRate, JapaneseSpeechVoice } from './preferences';

const XML_ENTITY_MAP: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&apos;'
};

// Strip invalid XML 1.0 control characters while preserving tab, LF, and CR.
// eslint-disable-next-line no-control-regex
const INVALID_XML_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

export function escapeSsmlText(text: string): string {
	return text
		.replace(INVALID_XML_CONTROL_RE, '')
		.replace(/[&<>"']/g, (char) => XML_ENTITY_MAP[char]);
}

export function rateToSsmlProsody(rate: JapaneseSpeechRate): string {
	const percent = Math.round((rate - 1) * 100);
	if (percent === 0) return '0%';
	return `${percent > 0 ? '+' : ''}${percent}%`;
}

export function buildJapaneseSpeechSsml(
	text: string,
	voice: JapaneseSpeechVoice,
	rate: JapaneseSpeechRate
): string {
	const escaped = escapeSsmlText(text);
	const prosodyRate = rateToSsmlProsody(rate);
	return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ja-JP"><voice name="${voice}"><prosody rate="${prosodyRate}">${escaped}</prosody></voice></speak>`;
}

export function resolveJapaneseSpeechText(item: {
	hiragana?: string | null;
	kanji?: string | null;
}): string {
	return item.hiragana?.trim() || item.kanji?.trim() || '';
}

export function buildJapaneseSpeechCacheKey(
	text: string,
	voice: JapaneseSpeechVoice,
	rate: JapaneseSpeechRate
): string {
	return `${voice}\0${rate}\0${text}`;
}
