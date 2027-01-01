export function soundEffectsEnabled(user: string): boolean {
	try {
		return localStorage.getItem(`sound-effects:${user}`) !== 'false';
	} catch {
		return false;
	}
}

export function saveSoundEffects(user: string, enabled: boolean): boolean {
	try {
		localStorage.setItem(`sound-effects:${user}`, String(enabled));
		return true;
	} catch {
		return false;
	}
}
