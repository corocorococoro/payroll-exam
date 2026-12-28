<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Question;
use App\Services\LearningCurriculumService;
use App\Services\LessonRunService;
use App\Services\PayrollCatalog;
use App\Services\StudyPlan;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LearnController extends Controller
{
    public function index(Request $request, LearningCurriculumService $curriculum, StudyPlan $plan, PayrollCatalog $catalog): Response
    {
        $course = Course::where('slug', 'kyuyo-2kyu')->firstOrFail();
        $overview = $curriculum->overview($request->user());
        // Keep links to longer drills, without running a second recommendation engine.
        $units = $course->units()->select(['id', 'name'])
            ->with(['lessons' => function ($lessons): void {
                $lessons->select(['id', 'unit_id', 'name'])
                    ->withCount(['questions as question_count' => function (Builder $query): void {
                        /** @var Builder<Question> $query */
                        $query->practiceBank();
                    }]);
            }])->get();

        return Inertia::render('learn/Index', [
            'payrollLab' => $catalog->enabled(),
            'curriculum' => $overview,
            'plan' => $plan->recommend($request->user(), $overview),
            'course' => ['name' => $course->name],
            'units' => $units,
            'drillLimit' => LessonRunService::QUESTION_COUNT,
        ]);
    }
}
