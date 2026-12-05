export const DEFAULT_SPEECH_CACHE_LIMIT = 20 * 1024 * 1024; // 20 MiB

export class JapaneseSpeechCache {
	private entries = new Map<string, ArrayBuffer>();
	private bytes = 0;

	constructor(private readonly limit = DEFAULT_SPEECH_CACHE_LIMIT) {}

	get byteSize(): number {
		return this.bytes;
	}

	has(key: string): boolean {
		return this.entries.has(key);
	}

	get(key: string): ArrayBuffer | undefined {
		const value = this.entries.get(key);
		if (value) {
			this.entries.delete(key);
			this.entries.set(key, value);
		}
		return value;
	}

	set(key: string, audio: ArrayBuffer): void {
		const previous = this.entries.get(key);
		if (previous) this.bytes -= previous.byteLength;
		this.entries.delete(key);
		if (audio.byteLength > this.limit) return;
		this.entries.set(key, audio);
		this.bytes += audio.byteLength;
		while (this.bytes > this.limit) {
			const oldest = this.entries.keys().next().value!;
			this.bytes -= this.entries.get(oldest)!.byteLength;
			this.entries.delete(oldest);
		}
	}

	clear(): void {
		this.entries.clear();
		this.bytes = 0;
	}
}
