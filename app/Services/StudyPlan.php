<?php

namespace App\Services;

use App\Models\User;

class StudyPlan
{
    /**
     * The same primary action appears on Home and Learn. A running exam
     * has a server deadline, so give it priority over untimed work.
     *
     * @param  array<string, mixed>  $curriculum
     * @return array<string, mixed>
     */
    public function recommend(User $user, array $curriculum): array
    {
        $due = $user->reviewItems()->dueForStudy()->count();
        $module = $curriculum['review'] ?? $curriculum['next'];
        $plan = ['review_due' => $due, 'next_module' => null];
        $attempts = $user->mockExamAttempts()->whereNull('finished_at')
            ->with('mockExam:id,name')
            ->get(['id', 'mock_exam_id', 'started_at', 'time_limit_minutes']);
        $running = $attempts->filter(fn ($attempt) => $attempt->remainingSeconds() > 0)
            ->sortBy(fn ($attempt) => $attempt->deadline()->getTimestamp())
            ->first();

        if ($running !== null) {
            return $plan + [
                'kind' => 'exam',
                'next_action_href' => "/mock-attempts/{$running->id}",
                'next_action_label' => '模試を再開する',
                'title' => $running->mockExam->name,
                'detail' => $running->deadline()->format('n月j日 H:i').'まで。画面を閉じても時間は進みます。',
            ];
        }
        if ($due > 0) {
            return $plan + [
                'kind' => 'review',
                'next_action_href' => '/review',
                'next_action_label' => "今日の復習{$due}問を始める",
                'title' => '今日の復習',
                'detail' => '前に解いた問題を、ヒントなしで思い出してみましょう。',
            ];
        }
        if ($module !== null) {
            $plan['next_module'] = ['name' => $module['name'], 'goal' => $module['goal'], 'count' => $module['session_question_count']];

            return $plan + [
                'kind' => $module['due'] ? 'spaced' : $module['phase'],
                'next_action_href' => $module['href'],
                'next_action_label' => "「{$module['name']}」を学ぶ",
                'title' => $module['name'],
                'detail' => $module['goal'],
            ];
        }
        $waiting = $curriculum['unavailable_count'] > 0 || $curriculum['module_count'] === 0;

        return $plan + [
            'kind' => $waiting ? 'waiting' : 'mock',
            'next_action_href' => $waiting ? '/learn' : '/mock-exams',
            'next_action_label' => $waiting ? '教材の公開状況を見る' : '模試を選ぶ',
            'title' => $waiting ? '教材を確認中です' : '2級の模擬試験',
            'detail' => $waiting ? '利用できる単元を一覧から選べます。' : 'これまでの学習を、時間を計って確かめましょう。',
        ];
    }
}
