<?php

use Illuminate\Support\Facades\File;

test('実務演習の本人負担率と月額表の全セルが2026年の資料集に一致する', function () {
    $cases = File::json(database_path('seeders/data/payroll-practice.json'));
    $sheets = array_column(File::json(database_path('seeders/data/reference-sheets-2026.json')), 'content', 'slug');
    $rates = array_column($sheets['kenpo-tokyo']['rows'], 1, 0);
    $half = static fn (string $label) => ((float) $rates[$label] / 2).'%';
    $employeeRates = [
        ['健康保険', '標準報酬月額', $half('健康保険料率（介護保険第2号非該当）')],
        ['子ども・子育て支援金', '標準報酬月額', $half('子ども・子育て支援金率')],
        ['厚生年金', '標準報酬月額', $half('厚生年金保険料率')],
        ['雇用保険', '通勤手当を含む総支給額', array_column($sheets['koyo-hoken']['rows'], 1, 0)['一般の事業']],
    ];
    $taxRows = [];
    foreach ($sheets['gensen-getsugaku']['rows'] as $row) {
        if ($row['min'] >= 251000 && $row['max'] <= 260000) {
            $taxRows[] = [
                number_format($row['min']).'以上 '.number_format($row['max']).'未満',
                number_format($row['by_dependents'][0]),
                number_format($row['by_dependents'][1]),
            ];
        }
    }
    expect($taxRows)->toHaveCount(3);
    foreach (array_slice($cases, 0, 3) as $case) {
        [$insurance, $incomeTax] = array_slice($case['documents'], -2);
        expect($insurance['rows'])->toBe($employeeRates)
            ->and($incomeTax['headers'])->toBe(['社会保険料等控除後の課税給与', '扶養0人', '扶養1人'])
            ->and($incomeTax['rows'])->toBe($taxRows);
    }
});

test('月次給与・変更・未打刻訂正・振込照合の全問を原資料から検算する', function () {
    $cases = File::json(database_path('seeders/data/payroll-practice.json'));
    expect(array_column($cases, 'id'))->toBe(['regular', 'change', 'correction', 'closing']);
    [$regular, $change, $correction, $closing] = $cases;
    $sheets = array_column(File::json(database_path('seeders/data/reference-sheets-2026.json')), 'content', 'slug');
    $taxTable = $sheets['gensen-getsugaku']['rows'];
    $yen = static function (string $cell): int {
        expect(preg_match('/([0-9,]+)円/u', $cell, $matches))->toBe(1);

        return (int) str_replace(',', '', $matches[1]);
    };

    // 教材の解答から独立して計算。本人負担は労使合計の料率を折半し、端数のない事例だけを扱う。
    $calculate = static function (int $salary, int $commute, int $standard, int $dependents, int $resident) use ($taxTable): array {
        $gross = $salary + $commute;
        $insurance = 0;
        foreach ([985, 23, 1830] as $rate) {
            expect($standard * $rate % 20000)->toBe(0);
            $insurance += intdiv($standard * $rate, 20000);
        }
        expect($gross * 5 % 1000)->toBe(0);
        $employment = intdiv($gross * 5, 1000);
        $taxable = $salary - $insurance - $employment;
        $band = collect($taxTable)->sole(fn ($row) => $row['min'] <= $taxable && $taxable < $row['max']);
        $tax = $band['by_dependents'][$dependents];
        $net = $gross - $insurance - $employment - $tax - $resident;

        return compact('gross', 'insurance', 'employment', 'taxable', 'tax', 'net');
    };

    $base = array_column($regular['documents'][0]['rows'], 1, 0);
    $standard = $yen($base['6月分の標準報酬月額']);
    $resident = $yen($base['住民税の特別徴収通知']);
    expect($base['扶養控除等申告書'])->toContain('0人');
    $july = $calculate($yen($base['基本給']), $yen($base['通勤手当']), $standard, 0, $resident);
    $updates = $change['documents'][0]['rows'];
    $old = array_column($updates, 1, 0);
    $new = array_column($updates, 2, 0);
    expect($yen($old['差引支給額']))->toBe($july['net'])
        ->and($yen($old['健康・支援金・厚年の本人負担合計']))->toBe($july['insurance'])
        ->and($yen($old['雇用保険料']))->toBe($july['employment'])
        ->and($yen($old['源泉所得税']))->toBe($july['tax'])
        ->and($new['税額表の扶養親族等'])->toContain('甲欄1人');
    $august = $calculate($yen($new['基本給']), $yen($new['電車通勤手当（全額非課税）']), $yen($new['控除対象月の標準報酬月額（健保・厚年）']), 1, $yen($new['住民税の通知月額']));
    expect($august['insurance'])->toBe($july['insurance']);

    $hours = array_column($correction['documents'][0]['rows'], 1, 0);
    $deductions = array_column($correction['documents'][1]['rows'], 1, 0);
    expect($hours['基本給'])->toContain('170時間')
        ->and($hours['割増条件'])->toContain('25%')
        ->and($hours['発見時'])->toContain('13時間')
        ->and($hours['訂正承認後'])->toContain('2時間')
        ->and($deductions['所得税'])->toContain('0人');
    $salary = $yen($hours['基本給']);
    $hourly = intdiv($salary * 125, 170 * 100);
    $fixed = $yen($hours['固定残業代']);
    expect($fixed)->toBe(13 * $hourly);
    $extra = (13 + 2) * $hourly - $fixed;
    $mori = $calculate($salary + $fixed + $extra, $yen($hours['通勤手当']), $yen($deductions['社会保険']), 0, $yen($deductions['住民税']));

    expect($yen($deductions['健康・支援金・厚年']))->toBe($mori['insurance']);

    // 青木は8月と同条件。承認前データでは2人の振込額だけが逆になっている。
    [$ledger, $transfers] = $closing['documents'];
    foreach ([1 => $august, 2 => $mori] as $column => $amounts) {
        $expected = [$amounts['gross'], $amounts['insurance'] + $amounts['employment'], $amounts['tax'], $column === 1 ? $yen($new['住民税の通知月額']) : $yen($deductions['住民税']), 0];
        expect(array_column($ledger['rows'], $column))->toBe(array_map(fn ($v) => number_format($v), $expected));
    }
    expect(array_column($transfers['rows'], 2, 0))->toBe([101 => number_format($mori['net']), 102 => number_format($august['net'])]);
    $answers = [
        'regular' => array_values($july),
        'change' => ['決定済み', $august['employment'], $august['taxable'], $august['tax'], $august['net'], $august['net'] - $july['net']],
        'correction' => ['当該明細の確定を保留', $hourly, $extra, $mori['gross'], $mori['employment'], $mori['taxable'], $mori['tax'], $mori['net']],
        'closing' => [
            $august['net'] + $mori['net'], '2名の金額が逆', $august['net'], $mori['net'], '修正後の個人別・合計を再照合',
            $august['tax'] + $mori['tax'], $yen($new['住民税の通知月額']) + $yen($deductions['住民税']), '10月支給後に8～10月支給',
        ],
    ];
    foreach ($cases as $case) {
        $expected = $answers[$case['id']];
        expect($case['tasks'])->toHaveCount(count($expected));
        foreach ($case['tasks'] as $i => $task) {
            if (is_int($expected[$i])) {
                expect($task['unit'])->toBe('円')->and($task['answer'])->toBe((string) $expected[$i]);
            } else {
                $correct = collect($task['options'])->sole(fn ($option) => str_starts_with($option, $expected[$i]));
                expect($task['answer'])->toBe($correct);
            }
        }
    }
});
