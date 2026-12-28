export const base = '/learn/payroll';
type Exercise = {
    revision: string;
    id: string;
    title: string;
    track: 'path' | 'practice';
};
export type Sheet = { title: string; headers: string[]; rows: string[][] };
export type Task = { prompt: string; options?: string[]; unit?: string };
export type Grade = {
    passed: boolean;
    results: { correct: boolean; answer: string; explanation: string }[];
};
export type ExerciseSummary = Exercise & { passed: boolean; count: number };
export type ActiveExercise = Exercise & {
    intro: string;
    documents?: Sheet[];
    tasks: Task[];
    modules: { name: string; href: string; passed: boolean }[];
};
