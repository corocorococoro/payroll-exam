export type Stats = {
    total_xp: number;
    current_streak: number;
    streak_freezes: number;
    today_xp: number;
    goal_met: boolean;
    daily_goal: number;
    exam_date: string | null;
    days_to_exam: number | null;
    xp_progress: XpProgress;
};

export type MascotStyleSlug =
    | 'default'
    | 'cozy-study'
    | 'study-parka'
    | 'cafe-apron'
    | 'payroll-cardigan'
    | 'morning-track'
    | 'focus-glasses'
    | 'library-jacket'
    | 'starry-academy'
    | 'exam-wish'
    | 'mint-overalls'
    | 'cozy-pajamas'
    | 'sunny-raincoat'
    | 'sky-sailor'
    | 'payroll-labcoat'
    | 'autumn-poncho'
    | 'scholar-vest'
    | 'winter-duffle'
    | 'festival-happi'
    | 'celebration-hakama';

export type KyuchanMood =
    | 'normal'
    | 'happy'
    | 'sad'
    | 'cheer'
    | 'wave'
    | 'study'
    | 'think'
    | 'point'
    | 'calculate'
    | 'rest'
    | 'approve'
    | 'clap'
    | 'curious'
    | 'confident'
    | 'sleepy'
    | 'write';

export type KyuchanEffect =
    'sparkle' | 'heart' | 'question' | 'confetti' | 'alert' | 'zzz';

export type XpProgress = {
    total_xp: number;
    level: number;
    title: string;
    level_start_xp: number;
    next_level_xp: number | null;
    xp_to_next: number | null;
    progress_percent: number;
    mascot_style: MascotStyleSlug;
    today_xp: number;
    daily_goal: number;
    goal_met: boolean;
    current_streak: number;
};

export type XpLevelReward = {
    level: number;
    threshold: number;
    title: string;
    message: string;
    style: MascotStyleSlug | null;
    style_name: string | null;
};

export type Choice = {
    key: string;
    text: string;
};

export type PlayerQuestion = {
    id: number;
    type: 'choice' | 'numeric';
    question_text: string;
    choices: Choice[] | null;
    is_calculation: boolean;
    reference_sheet_slugs: string[];
};

export type AnswerResult = {
    correct: boolean;
    assisted?: boolean;
    correct_answer: string;
    explanation: string;
    official_sources: OfficialSource[];
    common_mistake: string | null;
    selected_feedback: string | null;
    xp_earned: number;
    xp_status: 'earned' | 'already_credited' | 'incorrect';
    xp_bonus_earned: number;
    xp_total_earned: number;
    xp_progress: XpProgress;
    level_ups: XpLevelReward[];
    mastery_state: 'new' | 'learning' | 'review' | 'mastered';
    next_review_at: string;
};

export type OfficialSource = {
    label: string;
    url: string;
};

export type ReferenceSheetData = {
    slug: string;
    name: string;
    content: {
        type: string;
        columns?: string[];
        rows?: unknown[];
        notes?: string[];
        note?: string;
        example_rows?: {
            title: string;
            columns: string[];
            rows: string[][];
        }[];
    };
};

export type DrillUnit = {
    id: number;
    name: string;
    lessons: { id: number; name: string; question_count: number }[];
};

export type StudyPlan = {
    kind:
        'review' | 'guided' | 'check' | 'spaced' | 'exam' | 'mock' | 'waiting';
    next_action_href: string;
    next_action_label: string;
    title: string;
    detail: string;
    review_due: number;
    next_module: { name: string; goal: string; count: number } | null;
};

export type LessonComplete = {
    crown_level: number;
    crown_increased: boolean;
    bonus_xp: number;
    xp_bonus_earned: number;
    xp_total_earned: number;
    total_xp: number;
    current_streak: number;
    today_xp: number;
    goal_met: boolean;
    daily_goal: number;
    xp_progress: XpProgress;
    level_ups: XpLevelReward[];
    study_result?: {
        phase: 'guided' | 'check' | 'spaced';
        passed: boolean;
        retained: boolean;
        needs_more: boolean;
        remaining_concept_count: number;
        independent_correct_count: number;
        independent_accuracy: number;
        question_count: number;
        next_href: string;
        next_name: string;
        review_due_at: string | null;
    };
};

export type StudyExample = {
    question_text: string;
    answer_text: string;
    explanation: string;
    official_sources: OfficialSource[];
};

export type StudySupport = {
    approach: string[];
    memory_tip: string | null;
    example: StudyExample | null;
};

export type LessonInfo = {
    id: number;
    name: string;
    unit_name: string;
    unit_color: string;
    description: string;
    focus_label: string;
    study_guide: {
        worked_example?: string | null;
        why: string;
        goal: string;
        key_points: string[];
        common_traps: string[];
    };
};

export type StudyProgress = {
    answered_ids: number[];
    correct_count: number;
    earned_xp: number;
};

export type StudyInfo = StudyProgress & {
    run_id: string;
    slug: string;
    phase: 'guided' | 'check' | 'spaced';
    method: 'understand' | 'remember' | 'calculate';
    memory_tip: string | null;
    example: StudyExample | null;
    support_used: boolean;
};

export type CurriculumModule = {
    available: boolean;
    id: number;
    slug: string;
    name: string;
    section: string;
    goal: string;
    method: 'understand' | 'remember' | 'calculate';
    phase: 'guided' | 'check' | 'spaced';
    passed: boolean;
    retained: boolean;
    due: boolean;
    needs_support: boolean;
    question_count: number;
    session_question_count: number;
    prerequisite_names: string[];
    href: string;
};

export type LearningCurriculum = {
    unavailable_count: number;
    sections: { slug: string; name: string; description: string }[];
    modules: CurriculumModule[];
    next: CurriculumModule | null;
    review: CurriculumModule | null;
    passed_count: number;
    retained_count: number;
    module_count: number;
    due_count: number;
};
