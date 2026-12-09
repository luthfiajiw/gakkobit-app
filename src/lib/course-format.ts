export function formatDuration(totalMinutes: number): string {
	if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '0 menit';

	const normalizedMinutes = Math.round(totalMinutes);
	if (normalizedMinutes < 60) return `${normalizedMinutes} menit`;

	const hours = Math.floor(normalizedMinutes / 60);
	const minutes = normalizedMinutes % 60;
	return minutes > 0 ? `${hours} jam ${minutes} menit` : `${hours} jam`;
}

export function getModuleStatusLabel(status: string): string {
	switch (status) {
		case 'completed':
			return 'Selesai';
		case 'in_progress':
			return 'Sedang dipelajari';
		case 'locked':
			return 'Terkunci';
		default:
			return 'Belum dimulai';
	}
}
