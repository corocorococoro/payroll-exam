"""Check the private editorial drafts without changing the live question bank."""
import csv
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'database/seeders/data'
REVIEW = ROOT / 'docs/redesign'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def normalized(text):
    return ''.join(text.split())


def main():
    with (REVIEW / 'current-567.csv').open(encoding='utf-8-sig') as source:
        replace = {r['id']: (r['mock'], int(r['position'])) for r in csv.DictReader(source)
                   if r['mock'] and r['match'] == '設問と四肢'}

    bank = {q['id']: q for q in read(DATA / 'question-bank.json')['questions']}
    seen = {normalized(q['question_text']) for q in bank.values()}
    for group in ('path', 'practice'):
        for chapter in read(DATA / f'payroll-{group}.json'):
            for task in chapter['tasks']:
                text = normalized(task['prompt'])
                if text in seen:
                    raise ValueError(f"Duplicate prompt in {chapter['id']}")
                seen.add(text)

    drafts = {}
    for subject in ('labor', 'pay', 'social'):
        for draft in read(REVIEW / f'mock-{subject}.json'):
            key = draft['replaces']
            prompt = normalized(draft['prompt'])
            choices = draft['options']
            if (key in drafts or prompt in seen or not prompt or len(choices) != 4
                    or len(set(map(normalized, choices))) != 4 or draft['answer'] not in choices
                    or not draft['basis'].strip() or not draft['explanation'].strip()):
                raise ValueError(f'Invalid draft {key}')
            drafts[key] = draft
            seen.add(prompt)
    if set(drafts) != set(replace) or len(drafts) != 21:
        raise ValueError('Drafts do not match the 21 reference overlaps')

    used = set()
    for exam in read(DATA / 'mock-exams.json'):
        rows = exam['questions']
        if ([r['position'] for r in rows] != list(range(1, 41))
                or [r['points'] for r in rows] != [2] * 35 + [6] * 5
                or exam['time_limit_minutes'] != 120 or exam['passing_score'] != 70):
            raise ValueError(exam['slug'])
        modified = 0
        for row in rows:
            key = row['question_id']
            if key in used or key not in bank:
                raise ValueError(f'Invalid assignment {key}')
            used.add(key)
            if key in drafts:
                if replace[key] != (exam['slug'], row['position']) or row['points'] != 2:
                    raise ValueError(f'Invalid replacement {key}')
                modified += 1
        print(f"{exam['slug']}  40 questions / 100 points / {modified} proposed replacements")
    if len(used) != 120 or not set(drafts) <= used:
        raise ValueError('Incomplete coverage')


if __name__ == '__main__':
    main()
