<?php

namespace App\Http\Controllers;

use App\Services\LearningCurriculumService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PayrollLabController extends Controller
{
    /** @return array<string, array<string, mixed>> */
    private function exercises(): array
    {
        // Drafts are never part of the approved question bank or the diagnostic score.
        abort_unless(app()->environment(['local', 'testing']), 404);
        $exercises = [];
        foreach (['path', 'practice'] as $track) {
            $items = File::json(database_path("seeders/data/payroll-{$track}.json"));
            foreach ($items as $item) {
                $exercises[$item['id']] = [
                    'track' => $track,
                    'revision' => hash('sha256', json_encode($item, JSON_THROW_ON_ERROR)),
                    ...$item,
                ];
            }
        }

        return $exercises;
    }

    public function show(Request $request, LearningCurriculumService $curriculum, ?string $exercise = null): Response
    {
        $items = $this->exercises();
        abort_if($exercise !== null && ! isset($items[$exercise]), 404);
        $passed = DB::table('payroll_lab_passes')->where('user_id', $request->user()->id)
            ->pluck('revision')->all();
        $map = [];
        foreach ($items as $item) {
            $map[] = [
                ...Arr::only($item, ['id', 'title', 'track', 'revision']),
                'count' => count($item['tasks']),
                'passed' => in_array($item['revision'], $passed, true),
            ];
        }

        $active = null;
        if ($exercise !== null) {
            $item = $items[$exercise];
            $active = Arr::only($item, ['id', 'title', 'intro', 'documents', 'revision', 'track']);
            $active['tasks'] = array_map(fn (array $task): array => Arr::only($task, ['prompt', 'unit', 'options']), $item['tasks']);
            $active['modules'] = [];
            if (! empty($item['modules'])) {
                $modules = array_column($curriculum->overview($request->user())['modules'], null, 'slug');
                foreach ($item['modules'] as $slug) {
                    if (isset($modules[$slug]) && $modules[$slug]['available']) {
                        $active['modules'][] = Arr::only($modules[$slug], ['name', 'href', 'passed']);
                    }
                }
            }
        }

        return Inertia::render('learn/PayrollLab', ['exercises' => $map, 'active' => $active]);
    }

    public function grade(Request $request, string $exercise): JsonResponse
    {
        $item = $this->exercises()[$exercise] ?? null;
        abort_if($item === null, 404);
        abort_unless($request->input('revision') === $item['revision'], 409, '教材が更新されました。ページを再読み込みしてください。');
        $rules = ['answers' => ['required', 'array', 'list', 'size:'.count($item['tasks'])]];
        foreach ($item['tasks'] as $index => $task) {
            $rules["answers.{$index}"] = ['required', 'string', 'max:500',
                isset($task['options']) ? Rule::in($task['options']) : 'regex:/^[0-9]{1,12}$/D',
            ];
        }
        $answers = $request->validate($rules)['answers'];
        $results = [];
        $passed = true;
        foreach ($item['tasks'] as $index => $task) {
            $answer = isset($task['options']) ? $answers[$index] : (string) (int) $answers[$index];
            $correct = $task['answer'] === $answer;
            $passed = $passed && $correct;
            $results[] = ['correct' => $correct, ...Arr::only($task, ['answer', 'explanation'])];
        }
        if ($passed) {
            DB::table('payroll_lab_passes')->upsert([[
                'user_id' => $request->user()->id, 'exercise' => $exercise,
                'revision' => $item['revision'], 'passed_at' => now(),
            ]], ['user_id', 'exercise', 'revision'], ['passed_at']);
        }

        return response()->json(['passed' => $passed, 'results' => $results]);
    }
}
