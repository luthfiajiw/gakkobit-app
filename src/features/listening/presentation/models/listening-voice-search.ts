import { createLazyOptionSearch } from '$lib/models/lazy-option-search';
import {
	LISTENING_FALLBACK_VOICES,
	type ListeningVoiceInfo
} from '../../domain/entities/listening.entity';

export function listeningVoiceOption({ name, label, description }: ListeningVoiceInfo) {
	return { value: name, label: `${label} — ${description}` };
}

export function createListeningVoiceSearch(load: () => Promise<ListeningVoiceInfo[]>) {
	return createLazyOptionSearch(async () => {
		const voices = await load().catch(() => []);
		return (voices.length ? voices : LISTENING_FALLBACK_VOICES).map(listeningVoiceOption);
	});
}
