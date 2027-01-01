type Tone = (at: number, hz: number, duration: number, volume: number, endHz?: number) => void;

function playCue(duration: number, schedule: (tone: Tone) => void) {
	if (typeof AudioContext === 'undefined') return;
	let context: AudioContext;
	try {
		context = new AudioContext();
	} catch {
		// An unavailable audio device must not block the celebration.
		return;
	}

	function stop() {
		if (context.state !== 'closed') void context.close();
	}

	function tone(at: number, hz: number, duration: number, volume: number, endHz = hz) {
		at += start;
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		oscillator.frequency.setValueAtTime(hz, at);
		if (endHz !== hz) oscillator.frequency.exponentialRampToValueAtTime(endHz, at + duration);
		gain.gain.setValueAtTime(0, at);
		gain.gain.linearRampToValueAtTime(volume, at + 0.009);
		gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
		oscillator.connect(gain).connect(context.destination);
		oscillator.start(at);
		oscillator.stop(at + duration);
	}

	const start = context.currentTime;
	schedule(tone);

	// Never replay a blocked cue on a later gesture (including dismissal).
	if (context.state === 'suspended') void context.resume().catch(stop);
	const guard = window.setTimeout(() => {
		if (context.state !== 'running') stop();
	}, 150);
	const end = window.setTimeout(stop, duration);
	return () => {
		clearTimeout(guard);
		clearTimeout(end);
		stop();
	};
}

export function playPracticeUnlock() {
	return playCue(920, (tone) => {
		tone(0.34, 730, 0.055, 0.05, 230);
		tone(0.4, 980, 0.16, 0.045, 1480);
		tone(0.5, 1960, 0.38, 0.025);
	});
}

export function playMagicalVictory() {
	return playCue(2000, (tone) => {
		tone(0.05, 1320, 0.28, 0.032);
		tone(0.18, 1760, 0.27, 0.027);
		tone(0.29, 2217, 0.24, 0.023);
		tone(0.43, 330, 0.21, 0.11, 1050);
		tone(1.26, 554.37, 0.68, 0.072);
		tone(1.31, 830.61, 0.62, 0.054);
		tone(1.37, 1108.73, 0.59, 0.042);
	});
}

export function playSoftEnergy(delay: number, fill: number, compact: boolean, goal: boolean) {
	const volume = compact ? 0.012 : 0.029;
	const finish = (delay + fill) / 1000;
	return playCue(delay + fill + 850, (tone) => {
		tone(Math.max(0, delay / 1000 - 0.5), 420, 0.12, volume, 820);
		if (fill) tone(delay / 1000, 370, fill / 1000, volume * 0.55, 880);
		tone(finish, 1250, 0.32, volume);
		if (goal) {
			tone(finish + 0.12, 880, 0.45, volume);
			tone(finish + 0.23, 1320, 0.55, volume);
		}
	});
}
