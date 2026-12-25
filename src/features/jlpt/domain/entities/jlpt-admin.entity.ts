import type { PaginationQueryOptions } from '$lib/models/pagination.model';
import type {
	JlptLevel,
	JlptMondaiType,
	JlptNarabekaeSlots,
	JlptQuestionLevel,
	JlptQuestionUsage,
	JlptScriptTurn,
	JlptSection,
	JlptTimedSessionCode
} from './jlpt.entity';

export interface JlptAdminOption {
	index: number;
	label?: string;
	image_media_id?: string | null;
	image_url?: string;
	script_text?: string;
	voice?: string;
	script_hash?: string;
	audio_media_id?: string | null;
	audio_url?: string;
}

export interface JlptAdminStimulusGroup {
	id: string;
	level: JlptLevel;
	level_id: string;
	section: JlptSection;
	title: string;
	content_html: string;
	image_media_id?: string | null;
	image_url?: string;
	audio_media_id?: string | null;
	audio_url?: string;
	audio_script: JlptScriptTurn[];
	audio_script_hash?: string;
	question_count?: number;
	created_at: string;
	updated_at: string;
}

export interface JlptAdminStimulusGroupPayload {
	level: JlptLevel;
	section: JlptSection;
	title: string;
	content_html: string;
	image_media_id?: string | null;
	audio_media_id?: string | null;
	audio_script: JlptScriptTurn[];
}

export interface JlptAdminQuestionSummary {
	id: string;
	level: JlptQuestionLevel;
	level_id?: string | null;
	section: JlptSection;
	mondai_type: JlptMondaiType;
	usage: JlptQuestionUsage;
	stimulus_group_id?: string | null;
	stimulus_group_title?: string;
	prompt_text: string;
	points_weight: number;
	has_audio?: boolean;
	is_active: boolean;
	version: number;
	assigned_package_id?: string | null;
	assigned_package_title?: string | null;
	created_at: string;
	updated_at: string;
}

export interface JlptAdminQuestionDetail extends JlptAdminQuestionSummary {
	prompt_html: string;
	narabekae_slots?: JlptNarabekaeSlots | null;
	options: JlptAdminOption[];
	correct_index: number;
	explanation_html: string;
	audio_media_id?: string | null;
	audio_url?: string;
	audio_script: JlptScriptTurn[];
	audio_script_hash?: string;
	audio_pause_sec: number;
	image_media_id?: string | null;
	image_url?: string;
	grammar_point_id?: string | null;
	kanji_id?: string | null;
	kotoba_id?: string | null;
}

export interface JlptAdminQuestionOptionInput {
	label?: string;
	image_media_id?: string | null;
	script_text?: string;
	voice?: string;
	audio_media_id?: string | null;
}

export interface JlptAdminQuestionPayload {
	level: JlptQuestionLevel;
	section: JlptSection;
	mondai_type: JlptMondaiType;
	usage: JlptQuestionUsage;
	stimulus_group_id?: string | null;
	prompt_text: string;
	prompt_html: string;
	narabekae_slots?: JlptNarabekaeSlots | null;
	options: JlptAdminQuestionOptionInput[];
	correct_index: number;
	explanation_html: string;
	points_weight: number;
	audio_media_id?: string | null;
	audio_script: JlptScriptTurn[];
	audio_pause_sec: number;
	image_media_id?: string | null;
	grammar_point_id?: string | null;
	kanji_id?: string | null;
	kotoba_id?: string | null;
	is_active: boolean;
	version?: number;
}

export interface JlptRenderAudioResult {
	rendered_count: number;
	cached_count: number;
	audio_url?: string;
}

export interface JlptAdminPackageSummary {
	id: string;
	level: JlptLevel;
	level_id: string;
	code: string;
	title: string;
	description: string;
	order_index: number;
	is_free_teaser: boolean;
	is_published: boolean;
	total_questions: number;
	total_duration_minutes: number;
	version: number;
	created_at: string;
	updated_at: string;
}

export interface JlptAdminPackageQuestionItem {
	id?: string;
	question_id: string;
	order_index: number;
	points_weight: number;
	section: JlptSection;
	mondai_type: JlptMondaiType;
	prompt_text: string;
	stimulus_group_id?: string | null;
	stimulus_group_title?: string;
	has_audio?: boolean;
}

export interface JlptAdminPackageSession {
	id: string;
	session_code: JlptTimedSessionCode;
	title: string;
	order_index: number;
	duration_minutes: number;
	questions: JlptAdminPackageQuestionItem[];
}

export interface JlptAdminPackageDetail extends JlptAdminPackageSummary {
	sessions: JlptAdminPackageSession[];
}

export interface JlptAdminCreatePackagePayload {
	level: JlptLevel;
	code: string;
	title: string;
	description: string;
	order_index: number;
	is_free_teaser: boolean;
}

export interface JlptAdminUpdatePackageSessionInput {
	session_code: JlptTimedSessionCode;
	questions: Array<{
		question_id: string;
		order_index: number;
		points_weight: number;
	}>;
}

export interface JlptAdminUpdatePackagePayload {
	title: string;
	description: string;
	order_index: number;
	is_free_teaser: boolean;
	version: number;
	sessions: JlptAdminUpdatePackageSessionInput[];
}

export interface JlptAdminStimulusListQuery extends PaginationQueryOptions {
	level?: string;
	section?: string;
}

export interface JlptAdminQuestionListQuery extends PaginationQueryOptions {
	level?: string;
	section?: string;
	mondai_type?: string;
	usage?: string;
	unassigned_mock?: boolean;
}

export interface JlptAdminPackageListQuery extends PaginationQueryOptions {
	level?: string;
}
