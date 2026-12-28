<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\DailyActivity;
use App\Models\Question;
use App\Models\QuestionAttempt;
use App\Models\Unit;
use App\Services\DailyQuestService;
use App\Services\XpLevelService;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class MyPageController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $stat = $user->statOrCreate();
        $course = Course::where('slug', 'kyuyo-2kyu')->firstOrFail();
        $units = $course->units()->get();
        $quests = app(DailyQuestService::class)->ensureToday($user);

        $attempts = QuestionAttempt::query()
            ->where('user_id', $user->id)
            ->where('assisted', false)
            ->latest()->latest('id')->with('question:id,unit_id')
            ->get(['id', 'question_id', 'is_correct']);

        // Repeated drills must not make the estimate look artificially certain.
        // Use only the latest result for each unique question.
        $latestAttempts = $attempts->unique('question_id')->values();

        $accuracyByUnit = $units->map(function (Unit $unit) use ($latestAttempts): array {
            $unitAttempts = $latestAttempts->filter(fn (QuestionAttempt $attempt) => $attempt->question?->unit_id === $unit->id);
            $correct = $unitAttempts->where('is_correct', true)->count();

            return [
                'slug' => $unit->slug,
                'name' => $unit->name,
                'icon' => $unit->icon,
                'color' => $unit->color,
                'attempts' => $unitAttempts->count(),
                'correct' => $correct,
                'accuracy' => $unitAttempts->isEmpty() ? 0 : (int) round($correct / $unitAttempts->count() * 100),
            ];
        })->values();

        /** @var Collection<string, DailyActivity> $activities */
        $activities = $user->dailyActivities()
            ->whereDate('date', '>=', today()->subDays(83))
            ->orderBy('date')
            ->get()
            ->keyBy(fn (DailyActivity $activity) => $activity->date->toDateString());

        $heatmap = collect(range(83, 0))->map(function (int $daysAgo) use ($activities): array {
            $date = today()->subDays($daysAgo);
            $activity = $activities->get($date->toDateString());

            return [
                'date' => $date->toDateString(),
                'xp' => $activity === null ? 0 : $activity->xp,
                'goal_met' => $activity === null ? false : $activity->goal_met,
            ];
        });

        return Inertia::render('MyPage', [
            'summary' => [
                'daily_goal' => $user->daily_goal,
                'total_xp' => $stat->total_xp,
                'current_streak' => $stat->current_streak,
                'longest_streak' => $stat->longest_streak,
                'streak_freezes' => $stat->streak_freezes,
                'review_due' => $user->reviewItems()->dueForStudy()->count(),
                'days_to_exam' => $user->exam_date ? (int) today()->diffInDays($user->exam_date, false) : null,
                'xp_progress' => app(XpLevelService::class)->progress($user),
            ],
            'accuracy_by_unit' => $accuracyByUnit,
            'heatmap' => $heatmap,
            'quests' => $quests->map(fn ($quest) => [
                'type' => $quest->quest_type,
                'label' => match ($quest->quest_type) {
                    'earn_xp' => 'XPを獲得しよう',
                    'answer_questions' => '問題に答えよう',
                    'review_correct' => '復習を正解しよう',
                    'complete_lesson' => 'レッスンを完了しよう',
                    default => '今日のチャレンジ',
                },
                'target' => $quest->target,
                'progress' => $quest->progress,
                'completed' => $quest->completed,
                'xp_reward' => $quest->xp_reward,
            ]),
        ]);
    }
}
