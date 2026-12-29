import { page } from '$app/state';

export function practiceCourse() {
	return page.url.searchParams.get('practiceCourse');
}

export function withPracticeCourse(href: string, course = practiceCourse()) {
	if (!course) return href;
	return `${href}${href.includes('?') ? '&' : '?'}practiceCourse=${encodeURIComponent(course)}`;
}
