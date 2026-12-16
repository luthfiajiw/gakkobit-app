import type { JlptActiveQuestion, JlptAnswerInput, JlptStudentStimulusGroup } from './jlpt.entity';

export const PLACEMENT_STAGES = ['kana', 'N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type PlacementStageCode = (typeof PLACEMENT_STAGES)[number];

export type PlacementAttemptStatus = 'in_progress' | 'completed' | 'abandoned';
export type PlacementStageStatus = 'in_progress' | 'passed' | 'failed';

export const PLACEMENT_STAGE_LABELS: Record<PlacementStageCode, string> = {
	kana: 'Kana (Hiragana & Katakana)',
	N5: 'JLPT N5',
	N4: 'JLPT N4',
	N3: 'JLPT N3',
	N2: 'JLPT N2',
	N1: 'JLPT N1'
};

export interface PlacementStatusData {
	placement_level: string | null;
	placement_completed_at: string | null;
	onboarding_dismissed_at: string | null;
	should_prompt_onboarding: boolean;
	can_start: boolean;
	cooldown_remaining_seconds: number;
	next_available_at: string | null;
	in_progress_attempt_id: string | null;
	latest_completed_attempt_id: string | null;
	available_stages: PlacementStageCode[];
	server_now: string;
}

export interface PlacementStageHistoryItem {
	stage_code: PlacementStageCode;
	stage_order: number;
	status: PlacementStageStatus;
	total_questions: number;
	correct_count: number;
	accuracy_pct: number;
	started_at: string;
	submitted_at: string | null;
}

export interface PlacementActiveStage {
	stage_attempt_id: string;
	stage_code: PlacementStageCode;
	stage_order: number;
	title: string;
	stimulus_groups: JlptStudentStimulusGroup[];
	questions: JlptActiveQuestion[];
}

export interface PlacementRecommendedCourse {
	course_id: string;
	slug: string;
	title: string;
	level_code: string;
}

export interface PlacementSkillStat {
	skill: string;
	label: string;
	total_answers: number;
	correct_answers: number;
	accuracy_pct: number;
}

export interface PlacementWeakModuleCta {
	skill: string;
	label: string;
	route: string;
	accuracy_pct: number;
}

export interface PlacementResultSummary {
	current_level: string;
	recommended_level: string;
	is_recommendation_only: boolean;
	summary_text: string;
	recommended_course: PlacementRecommendedCourse | null;
	skill_breakdown: PlacementSkillStat[];
	weak_module_ctas: PlacementWeakModuleCta[];
	completed_at: string;
}

export interface PlacementAttemptDetail {
	attempt_id: string;
	status: PlacementAttemptStatus;
	current_stage: PlacementStageCode;
	available_stages: PlacementStageCode[];
	pass_threshold_pct: number;
	started_at: string;
	completed_at: string | null;
	stage_history: PlacementStageHistoryItem[];
	active_stage: PlacementActiveStage | null;
	result: PlacementResultSummary | null;
}

export interface PlacementStageSubmitResult {
	stage_code: PlacementStageCode;
	total_questions: number;
	correct_count: number;
	accuracy_pct: number;
	passed: boolean;
	attempt_completed: boolean;
	next_stage_code: PlacementStageCode | null;
	attempt: PlacementAttemptDetail;
}

export interface PlacementDismissResult {
	dismissed_at: string;
}

export interface PlacementAbandonResult {
	attempt_id: string;
	status: PlacementAttemptStatus;
}

export type PlacementStageAnswerInput = JlptAnswerInput;
