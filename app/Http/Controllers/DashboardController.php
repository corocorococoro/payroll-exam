<?php

namespace App\Http\Controllers;

use App\Models\Question;
use App\Services\DailyQuestService;
use App\Services\LearningCurriculumService;
use App\Services\PassReadinessService;
use App\Services\PayrollCatalog;
use App\Services\StudyPlan;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        if (! $user->onboarded) {
            return Inertia::render('Onboarding', [
                'defaults' => [
                    'daily_goal' => $user->daily_goal,
                    'reminder_time' => $user->reminder_time !== null
                        ? substr((string) $user->reminder_time, 0, 5)
                        : '20:00',
                    'reminder_enabled' => $user->reminder_enabled,
                    'exam_date' => $user->exam_date?->isBefore(today()) ? null : $user->exam_date?->toDateString(),
                    'today' => today()->toDateString(),
                ],
            ]);
        }

        $stat = $user->statOrCreate();
        $today = $user->dailyActivities()->whereDate('date', today())->first();
        // Freeze today's quest selection before the first study session.
        app(DailyQuestService::class)->ensureToday($user);
        $practice = Question::query()->published()->practiceBank()->get(['id', 'study_tier']);
        $practiceQuestionIds = $practice->pluck('id');
        $questionProgresses = $user->questionProgresses()->get()->whereIn('question_id', $practiceQuestionIds);
        $totalQuestions = $practiceQuestionIds->count();
        $seenQuestions = $questionProgresses->whereNotNull('first_seen_at')->count();
        $masteredQuestions = $questionProgresses->where('state', 'mastered')->count();
        $unseenQuestions = max(0, $totalQuestions - $seenQuestions);
        $coreQuestionIds = $practice->where('study_tier', 'core')->pluck('id');
        $coreProgresses = $questionProgresses->whereIn('question_id', $coreQuestionIds);
        $coreQuestionCount = $coreQuestionIds->count();
        $coreSeenQuestions = $coreProgresses->whereNotNull('first_seen_at')->count();
        $coreMasteredQuestions = $coreProgresses->where('state', 'mastered')->count();
        $coreUnseenQuestions = max(0, $coreQuestionCount - $coreSeenQuestions);
        $dailyNewTarget = min(10, $coreUnseenQuestions > 0 ? $coreUnseenQuestions : $unseenQuestions);
        $firstSeenToday = $questionProgresses
            ->filter(fn ($progress) => $progress->first_seen_at?->isToday() ?? false);
        $newCompletedToday = $coreUnseenQuestions > 0
            ? $firstSeenToday->whereIn('question_id', $coreQuestionIds)->count()
            : $firstSeenToday->count();
        $newCompletedToday = min($dailyNewTarget, $newCompletedToday);
        $dailyNewLabel = $dailyNewTarget === 0 ? '新しい問題は完了' : '今日の新しい問題';
        $latestMockScore = $user->mockExamAttempts()
            ->whereNotNull('finished_at')
            ->latest('finished_at')
            ->value('score');
        $readiness = app(PassReadinessService::class)->evaluate($user, $coreSeenQuestions, $coreQuestionCount);
        $curriculum = app(LearningCurriculumService::class)->overview($user);
        $catalog = app(PayrollCatalog::class);

        return Inertia::render('Dashboard', [
            'exercises' => $catalog->enabled() ? $catalog->overview($user, $catalog->exercises()) : [],
            'summary' => [
                ...app(StudyPlan::class)->recommend($user, $curriculum),
                'today_xp' => $today === null ? 0 : $today->xp,
                'daily_goal' => $user->daily_goal,
                'goal_met' => $today === null ? false : $today->goal_met,
                'total_xp' => $stat->total_xp,
                'current_streak' => $stat->current_streak,
                'days_to_exam' => $user->exam_date ? (int) today()->diffInDays($user->exam_date, false) : null,
                'payroll_lab' => $catalog->enabled(),
                'total_questions' => $totalQuestions,
                'seen_questions' => $seenQuestions,
                'mastered_questions' => $masteredQuestions,
                'coverage_percent' => $totalQuestions === 0 ? 0 : (int) round($seenQuestions / $totalQuestions * 100),
                'mastery_percent' => $totalQuestions === 0 ? 0 : (int) round($masteredQuestions / $totalQuestions * 100),
                'core_question_count' => $coreQuestionCount,
                'core_seen_questions' => $coreSeenQuestions,
                'core_mastered_questions' => $coreMasteredQuestions,
                'core_coverage_percent' => $coreQuestionCount === 0 ? 0 : (int) round($coreSeenQuestions / $coreQuestionCount * 100),
                'core_mastery_percent' => $coreQuestionCount === 0 ? 0 : (int) round($coreMasteredQuestions / $coreQuestionCount * 100),
                'latest_mock_score' => $latestMockScore,
                'readiness_label' => $readiness['label'],
                'readiness_detail' => $readiness['detail'],
                'qualifying_mock_count' => $readiness['qualifying_mock_count'],
                'mock_average' => $readiness['mock_average'],
                'daily_new_target' => $dailyNewTarget,
                'daily_new_label' => $dailyNewLabel,
                'new_completed_today' => $newCompletedToday,
            ],
        ]);
    }
}
