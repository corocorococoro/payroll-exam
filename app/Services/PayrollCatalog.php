<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class PayrollCatalog
{
    public function enabled(): bool
    {
        return app()->environment(['local', 'testing']);
    }

    /** @return array<string, array<string, mixed>> */
    public function exercises(): array
    {
        // Drafts are never part of the approved question bank or the diagnostic score.
        abort_unless($this->enabled(), 404);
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

    /**
     * Shared list for resuming and browsing. Never expose tasks or answer keys here.
     *
     * @param  array<string, array<string, mixed>>  $items
     * @return list<array<string, mixed>>
     */
    public function overview(User $user, array $items): array
    {
        $passed = DB::table('payroll_lab_passes')->where('user_id', $user->id)
            ->pluck('revision')->all();
        $map = [];
        foreach ($items as $item) {
            $map[] = [
                ...Arr::only($item, ['id', 'title', 'track', 'revision']),
                'count' => count($item['tasks']),
                'passed' => in_array($item['revision'], $passed, true),
            ];
        }

        return $map;
    }
}
