import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type {
	ListeningAttemptStartData,
	ListeningPracticeAnswerData,
	ListeningSubmitAttemptData,
	StudentListeningSetOverview
} from '../../domain/entities/listening.entity';
import type { ListeningRepository } from '../../domain/repositories/listening.repository';
import ListeningAttemptView from './listening-attempt-view.svelte';
import '../../../../routes/layout.css';

vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
vi.mock('$app/state', () => ({ page: { url: new URL('http://localhost/choukai/set-1') } }));

const overviewFixture: StudentListeningSetOverview = {
	id: '11111111-1111-4111-8111-111111111111',
	title: 'N5 Kadai Rikai — Di Stasiun',
	description: 'Latihan mendengarkan percakapan di stasiun.',
	level: 'N5',
	item_type: 'kadai',
	order_index: 1,
	item_count: 1,
	best_score: 80,
	attempts_count: 2,
	completed_today: false,
	created_at: '2026-01-01T00:00:00Z',
	updated_at: '2026-01-01T00:00:00Z'
};

function makeAttempt(mode: 'practice' | 'simulation'): ListeningAttemptStartData {
	return {
		attempt_id: '22222222-2222-4222-8222-222222222222',
		set_id: overviewFixture.id,
		title: overviewFixture.title,
		level: 'N5',
		item_type: 'kadai',
		mode,
		started_at: '2026-01-01T00:00:00Z',
		items: [
			{
				id: '33333333-3333-4333-8333-333333333333',
				item_type: 'kadai',
				order_index: 1,
				prompt_text: '女の人はこのあと何をしますか。',
				question_position: 'both',
				audio_url: 'https://cdn.example/item1.mp3',
				options: [
					{ index: 0, label: '切符を買う' },
					{ index: 1, label: '電車に乗る' }
				]
			}
		]
	};
}

const practiceAnswerFixture: ListeningPracticeAnswerData = {
	item_id: '33333333-3333-4333-8333-333333333333',
	selected_index: 0,
	is_correct: true,
	correct_index: 0,
	script: [
		{
			speaker: '女の人',
			voice: 'ja-JP-NanamiNeural',
			text: 'まず切符を買います。',
			furigana: [{ text: 'まず' }, { text: '切符', reading: 'きっぷ' }, { text: 'を買います。' }],
			pause_ms: 400
		}
	],
	explanation_html: '<p>Pembicara mengatakan akan membeli tiket terlebih dahulu.</p>'
};

function makeSubmitResult(mode: 'practice' | 'simulation'): ListeningSubmitAttemptData {
	return {
		attempt_id: '22222222-2222-4222-8222-222222222222',
		set_id: overviewFixture.id,
		mode,
		total_items: 1,
		correct_count: 1,
		score_percent: 100,
		started_at: '2026-01-01T00:00:00Z',
		submitted_at: '2026-01-01T00:02:00Z',
		items: [
			{
				id: '33333333-3333-4333-8333-333333333333',
				item_type: 'kadai',
				order_index: 1,
				prompt_text: '女の人はこのあと何をしますか。',
				question_position: 'both',
				audio_url: 'https://cdn.example/item1.mp3',
				options: [
					{ index: 0, label: '切符を買う' },
					{ index: 1, label: '電車に乗る' }
				],
				selected_index: 0,
				is_correct: true,
				correct_index: 0,
				script: practiceAnswerFixture.script,
				explanation_html: practiceAnswerFixture.explanation_html
			}
		],
		xp_awarded: 2,
		today_xp: 12,
		daily_xp_goal: 30,
		current_streak: 3
	};
}

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

afterEach(() => {
	if (mounted) {
		unmount(mounted);
		mounted = null;
	}
	target?.remove();
	target = null;
});

function createMockRepo(mode: 'practice' | 'simulation'): ListeningRepository {
	return {
		listSets: vi.fn(),
		getSetOverview: vi.fn(),
		startAttempt: vi.fn().mockResolvedValue(makeAttempt(mode)),
		answerPracticeItem: vi.fn().mockResolvedValue(practiceAnswerFixture),
		submitAttempt: vi.fn().mockResolvedValue(makeSubmitResult(mode)),
		getAttemptDetail: vi.fn()
	};
}

async function waitTick() {
	await Promise.resolve();
	flushSync();
}

describe('ListeningAttemptView', () => {
	it('supports practice mode replay, 0.75x/1x speed controls, and per-item transcript reveal', async () => {
		const repo = createMockRepo('practice');
		target = document.createElement('div');
		document.body.appendChild(target);
		mounted = mount(ListeningAttemptView, {
			target,
			props: { overview: overviewFixture, repository: repo }
		});
		flushSync();

		const startPracticeBtn = target.querySelector<HTMLButtonElement>('[data-start-mode="practice"]');
		expect(startPracticeBtn).not.toBeNull();
		startPracticeBtn?.click();
		await waitTick();

		expect(repo.startAttempt).toHaveBeenCalledWith(overviewFixture.id, { mode: 'practice' });
		expect(target.querySelector('[data-audio-replay-button]')).not.toBeNull();
		expect(target.querySelector('[data-audio-speed="0.75"]')).not.toBeNull();
		expect(target.querySelector('[data-audio-speed="1"]')).not.toBeNull();
		expect(target.querySelector('[data-audio-seek]')).not.toBeNull();

		const firstOption = target.querySelector<HTMLElement>('[data-listening-option="0"]');
		firstOption?.click();
		flushSync();

		const checkBtn = target.querySelector<HTMLButtonElement>('[data-check-practice-answer]');
		expect(checkBtn?.disabled).toBe(false);
		checkBtn?.click();
		await waitTick();

		expect(repo.answerPracticeItem).toHaveBeenCalledWith('22222222-2222-4222-8222-222222222222', {
			item_id: '33333333-3333-4333-8333-333333333333',
			selected_index: 0
		});
		expect(target.querySelector('[data-listening-script]')?.textContent).toContain('切符');
		expect(target.querySelector('[data-listening-explanation]')?.textContent).toContain(
			'membeli tiket terlebih dahulu'
		);
	});

	it('enforces simulation single-play lock with no replay/seek/speed and unlocks review on submit', async () => {
		const repo = createMockRepo('simulation');
		target = document.createElement('div');
		document.body.appendChild(target);
		mounted = mount(ListeningAttemptView, {
			target,
			props: { overview: overviewFixture, repository: repo }
		});
		flushSync();

		const startSimBtn = target.querySelector<HTMLButtonElement>('[data-start-mode="simulation"]');
		startSimBtn?.click();
		await waitTick();

		expect(repo.startAttempt).toHaveBeenCalledWith(overviewFixture.id, { mode: 'simulation' });
		// Simulation must NOT expose replay button, speed controls, seek slider, or practice check button
		expect(target.querySelector('[data-audio-replay-button]')).toBeNull();
		expect(target.querySelector('[data-audio-speed="0.75"]')).toBeNull();
		expect(target.querySelector('[data-audio-seek]')).toBeNull();
		expect(target.querySelector('[data-audio-progress-readonly]')).not.toBeNull();
		expect(target.querySelector('[data-check-practice-answer]')).toBeNull();

		// Simulate audio finishing once -> play button becomes permanently locked
		const audioEl = target.querySelector('audio');
		expect(audioEl).not.toBeNull();
		audioEl?.dispatchEvent(new Event('ended'));
		flushSync();

		const playBtn = target.querySelector<HTMLButtonElement>('[data-audio-play-button]');
		expect(playBtn?.disabled).toBe(true);
		expect(target.querySelector('[data-simulation-audio-badge]')?.textContent).toContain(
			'Sudah diputar'
		);

		// Select option & submit -> transitions to review with unlocked replay & transcript
		target.querySelector<HTMLElement>('[data-listening-option="0"]')?.click();
		flushSync();
		target.querySelector<HTMLButtonElement>('[data-submit-attempt-button]')?.click();
		await waitTick();

		expect(repo.submitAttempt).toHaveBeenCalledWith('22222222-2222-4222-8222-222222222222', {
			answers: [{ item_id: '33333333-3333-4333-8333-333333333333', selected_index: 0 }]
		});
		expect(target.querySelector('[data-choukai-stage="review"]')).not.toBeNull();
		expect(target.querySelector('[data-audio-replay-button]')).not.toBeNull();
		expect(target.querySelector('[data-listening-script]')?.textContent).toContain('切符');
	});
});
