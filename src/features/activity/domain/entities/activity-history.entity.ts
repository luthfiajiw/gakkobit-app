export const activityHistoryLabels = {
	lesson_completed: 'Lesson',
	course_completed: 'Kursus',
	quiz_submitted: 'Kuis',
	exam_submitted: 'Ujian modul',
	listening_submitted: 'Choukai',
	kanji_practiced: 'Latihan Kanji',
	grammar_practiced: 'Latihan Bunpou',
	reading_completed: 'Dokkai',
	speaking_assessed: 'Pelafalan',
	srs_reviewed: 'Review kartu',
	jlpt_mock_completed: 'Simulasi JLPT',
	placement_completed: 'Placement Test',
	mistake_review_completed: 'Review Bank Soal Salah'
} as const;

export type ActivityHistoryKind = keyof typeof activityHistoryLabels;

export interface ActivityHistoryItem {
	id: string;
	kind: ActivityHistoryKind;
	title: string;
	level: string | null;
	occurred_at: string;
	local_date: string;
	is_backfilled: boolean;
	metadata: {
		course_title?: string;
		module_title?: string;
		mode?: 'practice' | 'simulation';
		score_percent?: number;
		is_passed?: boolean;
		attempt_count?: number;
		exercise_type?: 'sentence_order' | 'grammar_star';
		correct_count?: number;
		total_items?: number;
		graduated_count?: number;
		overall_score?: number;
		estimated_score?: number;
		estimated_passed?: boolean;
		highest_passed_stage?: string;
		unique_cards?: number;
		review_count?: number;
		unknown_card_reviews?: number;
		reading?: string;
		meaning?: string;
		rating?: number;
		is_match?: boolean;
	};
	action: {
		type: 'open_material' | 'view_result' | 'expand_reviews';
		target: string;
		target_id: string;
		parent_id?: string;
		as_of?: string;
	} | null;
}

export interface ActivityHistoryPage {
	timezone: string;
	history_may_be_incomplete: boolean;
	items: ActivityHistoryItem[];
	pagination: { limit: number; has_more: boolean; next_cursor?: string };
}
