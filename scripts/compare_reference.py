"""Build the 2026 non-official reference comparison. Never output question text."""
import argparse
import csv
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / 'database/seeders/data'
AUDIT = ROOT / 'docs/audit/2026-09-05'
OUTPUT = ROOT / 'docs/redesign'
BANK_HASH = '064d098d610314cea92117f8e0d2be7d1cd7a14fd3168bdec339332706d8e8ff'
TEXT_HASH = 'f0ee12e2ffb37fb6177e5d6256aa0e39b8fec81b761569765eee7f5b8a41dae3'

# Editorial mapping to the primary public objective, never a claim of official coverage.
# 0 = exam guidance. Numbers are inclusive. Multiple subjects may occur in one item.
REFERENCE_MAP = """
0 587 650
1 7
2 101-138 150-180 214 217 274
3 139-149 181-200
4 775-785
5 8 652 667 675
6 201-213 215-216 218-244 251-273 275-295
7 245-250 296-300 762-763
8 555-556 582 629-633 653-655 685-688 691
9 9-10 29 31 56 76 651 664 666 684 696-698 700
10 330-337 363-378 405-406 409-415 437-445 481 483-485 487-495 501-528 546-548 656-659 671-674 689 692 694 787
11 33 551-554 557-581 583-586 626-628 634-649 660-661 668-670 676-683 693 699
12 5 54 588-625 662-663 695 746-747
13 338-344 351-360 529-533
14 401-404 477-480
15 3 52 361 416-425 451-462 534-535 541-545
16 362 426-436 463-476 536-540
17 4 53 550
18 690 701-732
19 733-745 748-750
20 11-13 21-28 34-44 57 65-75 95 665 764-765
21 14-20 45-50 58-64 78-94 96-100 751-761 766-767
22 768-771
23 798
24 315-329 379-389 407-408 482 486 799-800
25 32 301-306 345-349 390-392 394-398 446-450 496-500 786 796-797
26 307-314 350 393 399-400
27 788-791
28 30 77 549 792-795
"""
# Cross-cutting items without a single published objective use local descriptions.
OTHER = {1: '給与業務の流れ', 2: '年間業務', 6: '給与明細の構成',
         51: '給与業務の流れ', 55: '給与明細の構成',
         772: '短時間・有期雇用', 773: '短時間・有期雇用', 774: '短時間・有期雇用'}
# Amount to be calculated, not mere recognition of a threshold, rate or calculation method.
AMOUNTS = {85, 218, 243, 266, 296, 515, 516, 560, 675, 676, 749, 750}
# Knowledge slots where amount work also occurs, identified by inspecting yen cases.
EXTRA_AMOUNTS = {f'q-{n:04d}' for n in (
    177, 183, 243, 249, 251, 253, 255, 283, 288, 374, 391, 567, 571, 626, 708, 801, 802
)}
UNSTRUCTURED = {'q-0236', 'q-0748'}
METHODS = {'q-0692', 'q-0693', 'q-0717', 'q-0777', 'q-0779', 'q-0782'}

# Primary chapter by app topic when no identical stem exists. 0 = no direct equivalent.
CHAPTER_TOPICS = {
    0: """exam.scope""",
    1: """payroll.annual-workflow payroll.pay-cycle payroll.payslip
        payroll.workflow wage.deductions wage.digital
        wage.payment-deductions wage.payment-principles wage.schedule-emergency""",
    2: """wage.average wage.average-leave-allowance wage.definition
        wage.minimum wage.piecework wage.records
        wage.rounding""",
    3: """attendance.break-minimum attendance.statutory-holiday attendance.statutory-hours
        labor.breaks labor.holidays labor.hours
        labor.overtime-agreement labor.supervisor""",
    4: """labor.deemed-hours labor.discretionary labor.flex
        labor.leave-grant labor.leave-use labor.variable-hours
        leave.five-day-duty leave.initial-grant""",
    5: """premium.base premium.calculation-base premium.rates
        premium.time-unit""",
    6: """calculation.overtime-pay payroll.absence-vs-disciplinary-reduction premium.holiday-deep-night
        premium.over-60-hours premium.overtime-deep-night premium.rounding
        wage.absence-proration""",
    7: """social.care social.care-insurance-age social.health-benefits
        social.health-insurers social.pension-insured-benefits social.short-worker
        social.short-worker-coverage social.workplaces""",
    8: """social.pension-grade-range social.remuneration-rates social.remuneration-scope""",
    9: """social.acquisition-determination social.dependents social.employment-procedures
        social.leave-exemption social.loss-of-qualification-premium-month social.qualification""",
    10: """social.base-days social.monthly-revision social.monthly-revision-requirements
        social.regular-determination social.remuneration-application""",
    11: """calculation.social-insurance labor-insurance.annual-renewal labor.insurance-calculation
        rates.child-support-fund rates.employee-pension rates.employment-insurance
        rates.health-insurance-tokyo social.premium-calculation""",
    12: """calculation.monthly-withholding commute.car-distance-limit commute.car-under-2km
        commute.public-transport-limit tax.dependents tax.income-nontaxable
        tax.withholding-table withholding.declaration-timing withholding.table-base
        withholding.table-column""",
    13: """resident-tax.collection-period resident-tax.notified-amount tax.resident""",
    14: """calculation.net-pay commute.tax-vs-social-insurance payroll.integrated-components
        payroll.integrated-workflow""",
    15: """bonus.insurance bonus.leave-exemption bonus.net-pay
        bonus.standard bonus.standard-amount bonus.withholding
        bonus.withholding-method calculation.bonus-withholding""",
    16: """employment.benefits labor.childcare-care labor.conditions-rules
        labor.contract labor.maternity labor.part-time
        labor.termination-compensation labor.workers-comp payroll.my-number
        payroll.mynumber-handling rules.labor-contract rules.work-rules
        social.retirement-health""",
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read_csv(name):
    with (AUDIT / name).open(encoding='utf-8-sig', newline='') as stream:
        return list(csv.DictReader(stream))


def write_csv(directory, name, rows):
    with (directory / name).open('w', encoding='utf-8-sig', newline='') as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


def compact(text):
    return ''.join(text.split())


def parse_reference(path):
    text = path.read_text(encoding='utf-8')
    require(hashlib.sha256(text.encode()).hexdigest() == TEXT_HASH,
            'This mapping is bound to the original pdftotext -layout output. Check the edition and layout.')
    pages = text.split('\f')
    questions = {}
    page_numbers = {}
    page_texts = []
    for page_number, page in enumerate(pages, 1):
        if '解答・解説編' in page and page_number > 2:
            break
        if page_number < 3 or '（50問）' in page:
            continue
        for number in re.findall(r'^問(\d+)\s*$', page, re.M):
            page_numbers[int(number)] = page_number
        page_texts.append(re.sub(r'(?m)^\s*-\s*\d+\s*-\s*$', '', page))
    pieces = re.split(r'(?m)^問(\d+)\s*$', '\n'.join(page_texts))
    require(list(map(int, pieces[1::2])) == list(range(1, 801)), 'Missing or duplicate questions')
    for number, block in zip(pieces[1::2], pieces[2::2]):
        tokens = re.split(r'(?m)^[ \t]*([アイウエ])．', block)
        require(tokens[1::2] == list('アイウエ') and all(map(compact, tokens[::2])), number)
        questions[int(number)] = compact(tokens[0]), sorted(map(compact, tokens[2::2]))
    return questions, page_numbers


def map_reference():
    result = {}
    for line in REFERENCE_MAP.strip().splitlines():
        code, *ranges = line.split()
        for span in ranges:
            parts = span.split('-')
            for i in range(int(parts[0]), int(parts[-1]) + 1):
                require(i not in result, f'Duplicate mapping {i}')
                result[i] = f'official-{int(code):02d}' if int(code) else ''
    require(set(result).isdisjoint(OTHER) and set(result) | set(OTHER) == set(range(1, 801)),
            'Incomplete mapping')
    return result


def reference_action(i):
    if i in {564, 641}:
        return '復興税の期間を基準日と改正法で再確認'
    if 738 <= i <= 743 or i in {476, 587, 650}:
        return '2級で必要な深さを確認するまで保留'
    if i in {585, 737, 750}:
        return '復興税加算前の仮定と公表表の率を区別'
    if i in {653, 655, 658}:
        return '通勤手当の制度別比較へ'
    if i in {675, 676, 677}:
        return '月額表の検索と差引支給の演習へ接続'
    if i in {567, 579}:
        return '申告書未提出と扶養0人提出済みの比較へ'
    if i in AMOUNTS:
        return '前提・単位・丸め・再計算を確認'
    return '範囲と根拠を照合し独自に設計'


def compare(reference_path, output):
    reference, page_numbers = parse_reference(reference_path)
    stems = defaultdict(list)
    for number, (stem, _) in reference.items():
        stems[stem].append(number)
    reference_scope = map_reference()
    chapters = {t: n for n, topics in CHAPTER_TOPICS.items() for t in topics.split()}
    bank_text = (BANK / 'question-bank.json').read_text(encoding='utf-8')
    require(hashlib.sha256(bank_text.encode()).hexdigest() == BANK_HASH,
            'Bank changed. Recheck editorial classifications before updating the hash.')
    bank = json.loads(bank_text)
    mocks = json.loads((BANK / 'mock-exams.json').read_text(encoding='utf-8'))
    questions = bank['questions']
    ids = {q['id'] for q in questions}
    require(len(ids) == len(questions) == 567 and set(bank['topics']) == set(chapters),
            'Reassess bank version and chapter tags')
    inventory = {r['id']: r for r in read_csv('question-inventory.csv') if r['decision'] != 'retire'}
    require(set(inventory) == ids, 'Inventory mismatch')
    matrix = {r['id']: r for r in read_csv('mock-demand-matrix.csv')}
    mock = {}
    for exam in mocks:
        require(len(exam['questions']) == 40, exam['slug'])
        for slot in exam['questions']:
            key = slot['question_id']
            require(key in ids and key not in mock, key)
            mock[key] = (exam['slug'], slot['position'], slot['points'])
    require(len(mock) == 120, 'Check reserved questions')
    objectives = {}
    scope = defaultdict(list)
    for row in read_csv('official-objective-coverage.csv'):
        code = row['objective_id']
        objectives[code] = row['public_scope_item']
        for column in ('normal_ids', 'mock_1_ids', 'mock_2_ids', 'mock_3_ids'):
            for key in row[column].split():
                require(key in ids, key)
                scope[key].append(code)
    require(len(objectives) == 28, 'Check objective mapping')
    app_rows, ref_rows = [], []
    matched = {}
    for q in questions:
        key, topic = q['id'], q['topic_key']
        require(inventory[key]['topic'] == topic, key)
        exam, position, points = mock.get(key, ('', '', ''))
        candidates = stems[compact(q['question_text'])]
        i = candidates[0] if candidates else None
        match = 'なし'
        for candidate in candidates:
            choices = sorted(compact(c['text']) for c in q['choices'])
            same = choices == reference[candidate][1]
            require(candidate not in matched, 'Multiple app matches')
            matched[candidate] = (key, '設問と四肢' if same else '設問のみ')
            if same or match == 'なし':
                i, match = candidate, matched[candidate][1]
        chapter = (i - 1) // 50 + 1 if i else chapters[topic]
        structured = q['calc_params'] is not None
        calc = q.get('exam_role') == 'calculation' or structured
        require(calc == (structured or key in UNSTRUCTURED | METHODS), key)
        require(not exam or points == (6 if calc else 2), key)
        require((key in matrix) == bool(exam and calc), key)
        if key in matrix:
            require(matrix[key]['set'] == exam and int(matrix[key]['position']) == position, key)
        flags = []
        if i:
            flags.append('出典・利用条件確認と独自作問')
            if exam:
                flags.append('既読者の初見性を再評価')
        if key in METHODS:
            flags.append('式選択を金額演習と分離')
        if key in UNSTRUCTURED:
            flags.append('計算パラメータ整備')
        if key in EXTRA_AMOUNTS:
            require(not calc, key)
            flags.append('知識枠の金額算出と検算方法を再評価')
        if not scope[key]:
            flags.append('公開項目との対応確認')
        app_rows.append(dict(
            id=key, topic=topic, chapter=chapter, basis='設問一致' if i else '論点仮置き',
            pdf_no=' '.join(map(str, candidates)), match=match, objectives=' '.join(scope[key]),
            tier=q['study_tier'], role=q['role'], mock=exam, position=position, points=points,
            kind='計算' if calc else '知識',
            demand='式選択' if key in METHODS else '金額算出' if calc or key in EXTRA_AMOUNTS else '知識・判断',
            structured=int(structured), mock_scope=matrix.get(key, {}).get('scope', ''),
            action='／'.join(flags) or '根拠と技能を再確認', status='再設計未承認'))
    for i, (_, choices) in reference.items():
        code = reference_scope.get(i, '')
        key, match = matched.get(i, ('', 'なし'))
        ref_rows.append(dict(
            pdf_no=i, page=page_numbers[i], chapter=(i - 1) // 50 + 1,
            tentative_objective=code, topic=objectives[code] if code else OTHER.get(i, '試験案内'),
            kind='金額算出' if i in AMOUNTS else '知識・判断等',
            yen_only=int(all(re.fullmatch(r'[0-9,]+円', c) for c in choices)),
            id=key, match=match, action=reference_action(i), status='再設計未承認'))
    counts = []
    for code, label in objectives.items():
        group = [r for r in app_rows if code in r['objectives'].split()]
        normal = [r for r in group if not r['mock']]
        counts.append(dict(objective=code, topic=label,
                           pdf_primary=sum(c == code for c in reference_scope.values()),
                           study=len(normal), study_core=sum(r['tier'] == 'core' for r in normal),
                           study_amount=sum(r['demand'] == '金額算出' for r in normal),
                           **{exam['slug']: sum(r['mock'] == exam['slug'] for r in group)
                              for exam in mocks}))
    output.mkdir(exist_ok=True, parents=True)
    write_csv(output, 'reference-800.csv', ref_rows)
    write_csv(output, 'current-567.csv', app_rows)
    write_csv(output, 'scope-28.csv', counts)
    print('設問一致の内訳', Counter(r['match'] for r in app_rows))
    print('教材別の要求', Counter((r['mock'] or '通常', r['demand']) for r in app_rows))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('text', type=Path, help='UTF-8 text extracted with pdftotext -layout')
    parser.add_argument('--output', type=Path, default=OUTPUT)
    args = parser.parse_args()
    compare(args.text, args.output)
