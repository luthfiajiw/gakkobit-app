import { resolve } from '$app/paths';
import type { Pathname } from '$app/types';

export interface BreadcrumbItem {
	label: string;
	href: string;
}

const protectedBreadcrumbLabels: Readonly<Record<string, string>> = {
	'/dashboard': 'Dashboard',
	'/courses': 'Kursus',
	'/courses/[id]': 'Detail Kursus',
	'/courses/[id]/lessons': 'Materi',
	'/belajar': 'Belajar',
	'/review': 'Review',
	'/jlpt': 'Simulasi JLPT',
	'/jlpt/placement': 'Placement Test',
	'/jlpt/placement/results/[attemptId]': 'Hasil Placement Test',
	'/jlpt/mistakes': 'Bank Soal Salah',
	'/jlpt/mistakes/review': 'Review Soal Salah',
	'/jlpt/analysis': 'Analisis JLPT',
	'/jlpt/attempts/[attemptId]': 'Hasil Simulasi',
	'/jlpt/mock/[id]': 'Paket Simulasi',
	'/achievements': 'Pencapaian',
	'/certificates': 'Sertifikat',
	'/league': 'Liga',
	'/profile': 'Akun Saya',
	'/profile/social': 'Sosial',
	'/kotoba': 'Kotoba',
	'/kotoba/[id]': 'Set Kotoba',
	'/kotoba/[id]/play': 'Latihan Kotoba',
	'/kanji': 'Kanji',
	'/kanji/[id]': 'Detail Kanji',
	'/bunpou': 'Bunpou',
	'/bunpou/topics/[id]': 'Topik Bunpou',
	'/bunpou/points/[id]': 'Materi Bunpou',
	'/dokkai': 'Dokkai',
	'/dokkai/[id]': 'Materi Dokkai',
	'/choukai': 'Choukai',
	'/choukai/[id]': 'Materi Choukai',
	'/shadowing': 'Shadowing'
};

export function buildProtectedBreadcrumbs(
	routeId: string | null | undefined,
	params: Record<string, string | undefined>
): BreadcrumbItem[] {
	const route = routeId?.replace(/^\/\(protected\)/, '');
	if (!route || !protectedBreadcrumbLabels[route]) return [];

	const trail: BreadcrumbItem[] = [];
	let path = '';

	for (const segment of route.slice(1).split('/')) {
		path += `/${segment}`;
		const label = protectedBreadcrumbLabels[path];
		if (!label) continue;
		// Only link prefixes that are pages, not URL-only segments such as "results".
		const href = path.replace(/\[([^\]]+)\]/g, (_, key: string) =>
			encodeURIComponent(params[key] ?? '')
		);
		trail.push({ label, href: resolve(href as Pathname) });
	}

	return trail;
}
