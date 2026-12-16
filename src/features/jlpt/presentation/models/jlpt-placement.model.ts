export function formatCooldownRemaining(seconds: number): string {
	if (!Number.isFinite(seconds) || seconds <= 0) return 'Tersedia sekarang';
	const days = Math.floor(seconds / 86400);
	const hours = Math.floor((seconds % 86400) / 3600);
	if (days > 0) {
		return hours > 0 ? `${days} hari ${hours} jam lagi` : `${days} hari lagi`;
	}
	const mins = Math.max(1, Math.floor((seconds % 3600) / 60));
	if (hours > 0) {
		return `${hours} jam ${mins} menit lagi`;
	}
	return `${mins} menit lagi`;
}

export function normalizePlacementCtaRoute(route: string, skill: string): string {
	const trimmed = route.trim();
	if (trimmed === '/grammar' || trimmed === '/tata-bahasa') return '/bunpou';
	if (trimmed === '/reading') return '/dokkai';
	if (trimmed === '/listening') return '/choukai';
	if (trimmed.startsWith('/')) return trimmed;

	switch (skill) {
		case 'kana':
			return '/courses';
		case 'moji_goi':
			return '/kotoba';
		case 'bunpou':
			return '/bunpou';
		case 'dokkai':
			return '/dokkai';
		case 'choukai':
			return '/choukai';
		default:
			return '/belajar';
	}
}
