<?php

use App\Models\User;
use Database\Seeders\ContentSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

use function Pest\Laravel\actingAs;

test('給与実務の草案は未ログインと本番環境から利用できない', function () {
    $url = '/learn/payroll/regular';
    $this->get($url)->assertRedirect(route('login'));
    actingAs(User::factory()->create(['onboarded' => true]));
    $this->get('/learn/payroll/unknown')->assertNotFound();
    app()->detectEnvironment(fn () => 'production');
    $this->get($url)->assertNotFound();
    $this->withSession(['_token' => 'lab-test'])->postJson($url, ['_token' => 'lab-test'])->assertNotFound();
});

test('16章と4ケースを正答や解説なしで配信し、採点後は本人だけが新版の全問正解を確認できる', function () {
    $this->seed(ContentSeeder::class);
    $user = User::factory()->create(['onboarded' => true]);
    actingAs($user);
    $base = '/learn/payroll';
    $overview = $this->get($base)->assertOk()->inertiaProps('exercises');
    expect($overview)->toHaveCount(20)
        ->and(array_unique(array_column($overview, 'id')))->toHaveCount(20)
        ->and(array_sum(array_column($overview, 'count')))->toBe(60);
    $all = array_merge(File::json(database_path('seeders/data/payroll-path.json')), File::json(database_path('seeders/data/payroll-practice.json')));
    $modules = 0;
    foreach ($all as $item) {
        $url = $base.'/'.$item['id'];
        $active = $this->get($url)->assertOk()->inertiaProps('active');
        $modules += count($active['modules']);
        foreach ($active['documents'] ?? [] as $sheet) {
            foreach ($sheet['rows'] as $row) {
                expect($row)->toHaveCount(count($sheet['headers']));
            }
        }
        foreach ($active['tasks'] as $i => $task) {
            expect($task)->not->toHaveKey('answer')->not->toHaveKey('explanation');
            $original = $item['tasks'][$i];
            expect($original['explanation'])->not->toBeEmpty();
            if (isset($task['options'])) {
                expect(array_unique($task['options']))->toHaveCount(count($task['options']))
                    ->and($task['options'])->toContain($original['answer']);
            } else {
                expect($original['answer'])->toMatch('/^[0-9]+$/');
            }
        }
        $this->postJson($url, ['revision' => $active['revision'], 'answers' => array_column($item['tasks'], 'answer')])
            ->assertOk()->assertJsonPath('passed', true)->assertJsonCount(count($item['tasks']), 'results');
    }
    expect($modules)->toBe(57);
    expect(array_unique(array_column($this->get($base)->inertiaProps('exercises'), 'passed')))->toBe([true]);
    DB::table('payroll_lab_passes')->where('exercise', 'regular')->update(['revision' => str_repeat('0', 64)]);
    expect(array_sum(array_column($this->get($base)->inertiaProps('exercises'), 'passed')))->toBe(19);
    actingAs(User::factory()->create(['onboarded' => true]));
    expect(array_sum(array_column($this->get($base)->inertiaProps('exercises'), 'passed')))->toBe(0);
    expect($user->attempts()->count())->toBe(0);
    $this->assertDatabaseCount('mock_exam_attempts', 0);
});

test('旧版・不正入力を拒否し一問でも誤りなら完了しない', function () {
    actingAs(User::factory()->create(['onboarded' => true]));
    $url = '/learn/payroll/regular';
    $active = $this->get($url)->assertOk()->inertiaProps('active');
    $payload = ['revision' => $active['revision']];
    $this->postJson($url, ['revision' => 'old'])->assertConflict();
    $answers = array_column(File::json(database_path('seeders/data/payroll-practice.json'))[0]['tasks'], 'answer');
    foreach ([[], array_slice($answers, 1), ['A', ...array_slice($answers, 1)], array_reverse($answers, true)] as $invalid) {
        $this->postJson($url, $payload + ['answers' => $invalid])->assertUnprocessable();
    }
    $answers[0] = '0';
    $this->postJson($url, $payload + ['answers' => $answers])->assertOk()->assertJsonPath('passed', false)
        ->assertJsonPath('results.0.correct', false)->assertJsonPath('results.1.correct', true);
    $this->assertDatabaseCount('payroll_lab_passes', 0);
});
