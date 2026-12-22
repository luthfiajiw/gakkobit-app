import type { LearningPath, PathNode } from '../../domain/entities/belajar-path.entity';

export const labels: Record<PathNode['type'], string> = {
	kotoba: 'Kotoba',
	kanji: 'Kanji',
	grammar: 'Bunpou',
	reading: 'Dokkai',
	listening: 'Choukai',
	speaking: 'Shadowing'
};
export function pathActivities(path: LearningPath) {
	return path.units.flatMap((unit) => unit.activities);
}
export function prerequisiteQuery(prerequisite: PathNode['prerequisite']) {
	const key = prerequisite.type === 'lesson_completed' ? 'lesson' : 'module';
	return new URLSearchParams({ [key]: prerequisite.id });
}
export function offset(i: number) {
	return [0, -14, -20, -14, 0, 14, 20, 14][i % 8];
}
