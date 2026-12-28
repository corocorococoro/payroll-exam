<?php

namespace App\Http\Controllers;

use App\Services\LearningCurriculumService;
use App\Services\PayrollCatalog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PayrollLabController extends Controller
{
    public function __construct(private readonly PayrollCatalog $catalog) {}

    public function show(Request $request, LearningCurriculumService $curriculum, ?string $exercise = null): Response
    {
        $items = $this->catalog->exercises();
        abort_if($exercise !== null && ! isset($items[$exercise]), 404);
        $map = $this->catalog->overview($request->user(), $items);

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
        $item = $this->catalog->exercises()[$exercise] ?? null;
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
