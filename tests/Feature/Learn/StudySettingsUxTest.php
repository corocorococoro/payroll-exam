<?php

use App\Models\User;
use Database\Seeders\ContentSeeder;

use function Pest\Laravel\actingAs;

test('試験日が未定でも初回設定から学習へ進める', function () {
    $this->seed(ContentSeeder::class);
    $user = User::factory()->create(['onboarded' => false, 'exam_date' => null]);
    actingAs($user)->get('/dashboard')->assertInertia(fn ($page) => $page->where('defaults.exam_date', null));
    $this->post('/onboarding', [
        'daily_goal' => 20, 'exam_date' => null, 'reminder_enabled' => false,
    ])->assertSessionHasNoErrors()->assertRedirect('/dashboard');
    $this->get('/dashboard')->assertInertia(fn ($page) => $page
        ->where('summary.days_to_exam', null)->where('stats.days_to_exam', null)
        ->where('summary.next_action_href', '/study/payslip')
        ->has('summary.next_module.goal')->where('summary.payroll_lab', true));
});

test('過ぎた受験日が他の設定変更を妨げず、新しい過去日は拒否し、日程の解除もできる', function () {
    $old = today()->subDays(3)->toDateString();
    $user = User::factory()->create(['onboarded' => true, 'exam_date' => $old]);
    actingAs($user);
    $settings = ['daily_goal' => 30, 'reminder_enabled' => false, 'sound_enabled' => false];
    $this->patch('/settings/learning', $settings + ['exam_date' => $old])->assertSessionHasNoErrors();
    expect($user->refresh()->exam_date->toDateString())->toBe($old);
    $this->patch('/settings/learning', $settings + ['exam_date' => today()->subDay()->toDateString()])->assertSessionHasErrors(['exam_date']);
    $this->patch('/settings/learning', $settings + ['exam_date' => null])->assertSessionHasNoErrors();
    expect($user->refresh()->exam_date)->toBeNull();
});
