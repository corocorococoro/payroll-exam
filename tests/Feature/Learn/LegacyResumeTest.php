<?php

use App\Models\Lesson;
use App\Models\User;
use Database\Seeders\ContentSeeder;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\seed;

test('旧レッスンを開き直すと今回の正誤とXPだけを復元し、全問解答後は再送せず完了できる', function () {
    seed(ContentSeeder::class);
    $user = User::factory()->create()->refresh();
    $lesson = Lesson::where('slug', 'chingin-shiharai')->firstOrFail();
    [$first, $second] = $lesson->questions()->practiceBank()->where('type', 'choice')->limit(2)->get();
    $url = "/lessons/{$lesson->id}";
    $client = actingAs($user);
    $payload = ['context' => 'lesson', 'lesson_id' => $lesson->id, 'question_id' => $first->id];
    $client->withSession(lessonRun($first))->postJson('/answers', $payload + ['answer' => incorrectChoice($first)])->assertOk();
    $this->travel(5)->seconds();
    $client->withSession(lessonRun($first, $second))
        ->get($url)->assertInertia(fn ($page) => $page
        ->component('learn/Lesson')->where('resume.answered_ids', [])->where('resume.earned_xp', 0)
        );
    $client->postJson('/answers', $payload + ['answer' => incorrectChoice($first)])->assertOk();
    $client->postJson('/answers', [
        'context' => 'review', 'question_id' => $first->id, 'answer' => correctChoice($first),
    ])->assertOk();
    $client->get($url)->assertInertia(fn ($page) => $page
        ->where('resume.answered_ids', [$first->id])->where('resume.correct_count', 0)->where('resume.earned_xp', 0)
        ->missing('questions.0.answer')->missing('questions.0.explanation')
    );
    $response = $client->postJson('/answers', [
        'context' => 'lesson', 'lesson_id' => $lesson->id, 'question_id' => $second->id, 'answer' => correctChoice($second),
    ])->assertOk();
    $client->get($url)->assertInertia(fn ($page) => $page
        ->where('resume.answered_ids', [$first->id, $second->id])
        ->where('resume.correct_count', 1)->where('resume.earned_xp', $response->json('xp_earned'))
    );
    $client->postJson($url.'/complete')->assertOk();
    $client->postJson($url.'/complete')->assertUnprocessable();
});
