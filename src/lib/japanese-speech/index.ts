export {
	AzureJapaneseSpeech,
	type FetchJapaneseSpeechToken,
	type SynthesizeJapaneseSpeech
} from './azure';
export { DEFAULT_SPEECH_CACHE_LIMIT, JapaneseSpeechCache } from './cache';
export {
	JapaneseSpeechPlayer,
	awaitAudioContextResume,
	createDefaultAudioContext,
	isAbortError,
	isAutoplayBlockedError,
	playAudioBuffer,
	sharedJapaneseSpeech,
	sharedJapaneseSpeechCache,
	startAudioContextResume,
	type AudioResumeHandle,
	type JapaneseSpeechPlayOutcome,
	type JapaneseSpeechPlaybackState,
	type JapaneseSpeechPlayerOptions
} from './player';
export {
	DEFAULT_JAPANESE_SPEECH_PREFERENCES,
	JAPANESE_SPEECH_RATES,
	JAPANESE_SPEECH_STORAGE_KEY,
	JAPANESE_SPEECH_VOICES,
	createJapaneseSpeechPreferencesStore,
	isJapaneseSpeechRate,
	isJapaneseSpeechVoice,
	japaneseSpeechPreferences,
	loadJapaneseSpeechPreferences,
	parseJapaneseSpeechPreferences,
	saveJapaneseSpeechPreferences,
	type JapaneseSpeechPreferences,
	type JapaneseSpeechPreferencesStore,
	type JapaneseSpeechRate,
	type JapaneseSpeechRateOption,
	type JapaneseSpeechVoice,
	type JapaneseSpeechVoiceOption,
	type SpeechStorage
} from './preferences';
export {
	buildJapaneseSpeechCacheKey,
	buildJapaneseSpeechSsml,
	escapeSsmlText,
	rateToSsmlProsody,
	resolveJapaneseSpeechText
} from './ssml';
export { getJapaneseSpeechToken, type JapaneseSpeechToken } from './token';
