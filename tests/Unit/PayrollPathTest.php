<?php

use Illuminate\Support\Facades\File;

test('16章は既存57単元を前提単元の後に一度ずつ配置する', function () {
    $curriculum = File::json(database_path('seeders/data/learning-curriculum.json'));
    $modules = array_column($curriculum['modules'], 'prerequisites', 'slug');
    $chapters = File::json(database_path('seeders/data/payroll-path.json'));
    expect($modules)->toHaveCount(57);
    expect($chapters)->toHaveCount(16);

    $seen = [];
    foreach ($chapters as $position => $chapter) {
        expect($chapter['id'])->toBe(sprintf('chapter-%02d', $position + 1));
        foreach ($chapter['modules'] as $slug) {
            expect($modules)->toHaveKey($slug);
            expect($seen)->not->toContain($slug);
            foreach ($modules[$slug] as $required) {
                expect($seen)->toContain($required);
            }
            $seen[] = $slug;
        }
    }
    expect(array_diff(array_keys($modules), $seen))->toBe([]);
});

test('章末の数値解答を資料の支給額・控除額から独立に検算する', function () {
    $chapters = File::json(database_path('seeders/data/payroll-path.json'));
    $actual = [];
    $amounts = [];
    foreach ($chapters as $index => $chapter) {
        $number = $index + 1;
        foreach ($chapter['tasks'] as $task) {
            if (isset($task['unit'])) {
                $actual[$number][] = $task['answer'];
            }
        }

        // 資料の金額を掲載順に取得。第16章は承認額と振込予定額を別々に集計する。
        foreach ($chapter['documents'][0]['rows'] as $row) {
            preg_match_all('/([0-9,]+)円/u', $row[1], $matches);
            foreach ($matches[1] as $amount) {
                $amounts[$number][] = (int) str_replace(',', '', $amount);
            }
        }
    }

    $workedMinutes = (18 - 9) * 60 + 30 - 60;
    [$base, $role, $commute] = $amounts[5];
    [$hourly, $absence] = $amounts[6];
    [$apr, $may, $jun, $lower, $upper] = $amounts[8];
    $average = intdiv($apr + $may + $jun, 3);
    [$standard, $wages] = $amounts[9];
    [$total, $exempt, $premiums] = $amounts[10];
    [, $oldTax, $newTax] = $amounts[11];
    $gross = array_sum(array_slice($amounts[12], 0, 3));
    $deductions = array_sum(array_slice($amounts[12], 3));
    [$bonus, $bonusPremiums] = $amounts[14];

    $expected = [
        3 => [$workedMinutes, $workedMinutes - 8 * 60],
        4 => [12 - 1],
        5 => [$base + $role + $commute, $role + $commute],
        6 => [intdiv($hourly * (125 + 150), 100), $absence * 2],
        8 => [$average, $average >= 290_000 ? $upper : $lower],
        9 => [intdiv($standard * 915, 10_000), intdiv($wages * 5, 1000)],
        10 => [$total - $exempt - $premiums],
        11 => [$oldTax, $oldTax - $newTax],
        12 => [$gross, $gross - $deductions],
        14 => [intdiv($bonus, 1000) * 1000, intdiv(($bonus - $bonusPremiums) * 4084, 100_000)],
        16 => [array_sum($amounts[16])],
    ];
    expect(array_keys($actual))->toBe(array_keys($expected));
    foreach ($expected as $number => $values) {
        expect($actual[$number])->toBe(array_map('strval', $values));
    }

    $rows = $chapters[15]['documents'][0]['rows'];
    $approved = array_column($rows, 1);
    $transfers = array_column($rows, 2);
    expect($transfers)->not->toBe($approved);
    sort($approved);
    sort($transfers);
    expect($transfers)->toBe($approved);
});
