<?php

use App\Models\MockExam;
use App\Models\Question;
use App\Models\User;
use Database\Seeders\ContentSeeder;

use function Pest\Laravel\actingAs;

test('ホームと学習一覧で次の行動が一致し、実務の正解はホームに渡さない', function () {
    $this->seed(ContentSeeder::class);
    $user = User::factory()->create(['onboarded' => true]);
    actingAs($user);
    $this->get('/dashboard')->assertInertia(fn ($page) => $page->where('summary.kind', 'guided')
        ->where('summary.next_action_href', '/study/payslip')
        ->has('exercises', 20)->missing('exercises.0.tasks')->missing('exercises.0.documents')
        ->missing('summary.recommended_lesson_id'));
    $this->get('/learn')->assertInertia(fn ($page) => $page->where('plan.kind', 'guided')->where('plan.next_action_href', '/study/payslip'));
    $user->reviewItems()->create(['question_id' => Question::query()->published()->practiceBank()->firstOrFail()->id, 'due_date' => today(), 'box' => 1, 'lapses' => 1]);
    foreach (['/dashboard' => 'summary', '/learn' => 'plan'] as $url => $key) {
        $this->get($url)->assertInertia(fn ($page) => $page->where("$key.kind", 'review')->where("$key.next_action_href", '/review'));
    }
});

test('制限時間内の本人の模試だけを優先し、期限後は通常の学習に戻る', function () {
    $this->seed(ContentSeeder::class);
    $user = User::factory()->create(['onboarded' => true]);
    $exam = MockExam::firstOrFail();
    $attempt = $user->mockExamAttempts()->create(['mock_exam_id' => $exam->id, 'time_limit_minutes' => 120, 'started_at' => now(), 'answers' => []]);
    $attempt->update(['started_at' => now()->subMinutes(112)]);
    $user->mockExamAttempts()->create([
        'mock_exam_id' => MockExam::whereKeyNot($exam->id)->firstOrFail()->id,
        'time_limit_minutes' => 90, 'started_at' => now(), 'answers' => [],
    ]);
    actingAs($user)->get('/dashboard')->assertInertia(fn ($page) => $page->where('summary.kind', 'exam')->where('summary.next_action_href', "/mock-attempts/{$attempt->id}"));
    $this->get('/learn')->assertInertia(fn ($page) => $page->where('plan.kind', 'exam'));
    actingAs(User::factory()->create(['onboarded' => true]))->get('/dashboard')->assertInertia(fn ($page) => $page->where('summary.kind', 'guided'));
    $this->travel(121)->minutes();
    actingAs($user)->get('/dashboard')->assertInertia(fn ($page) => $page->where('summary.kind', 'guided'));
    expect($attempt->refresh()->finished_at)->toBeNull();
});
