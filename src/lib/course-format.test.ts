import { describe, expect, it } from 'vitest';
import { formatDuration } from './course-format';

describe('formatDuration', () => {
	it('formats minutes under one hour without rounding to hours', () => {
		expect(formatDuration(45)).toBe('45 menit');
		expect(formatDuration(1)).toBe('1 menit');
	});

	it('formats exact hours without trailing minutes', () => {
		expect(formatDuration(60)).toBe('1 jam');
		expect(formatDuration(120)).toBe('2 jam');
	});

	it('formats mixed hours and minutes precisely without rounding', () => {
		expect(formatDuration(90)).toBe('1 jam 30 menit');
		expect(formatDuration(155)).toBe('2 jam 35 menit');
		expect(formatDuration(215)).toBe('3 jam 35 menit');
	});

	it('handles zero, negative, and non-finite inputs safely', () => {
		expect(formatDuration(0)).toBe('0 menit');
		expect(formatDuration(-15)).toBe('0 menit');
		expect(formatDuration(Number.NaN)).toBe('0 menit');
	});
});
