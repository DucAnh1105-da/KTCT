import type { Question, SessionItem } from "../types";

export interface SessionFilters {
  chapters: string[];
  types: string[];
  difficulties: string[];
  answeredOnly: boolean;
  excludeIds?: string[];
}

export function filterQuestions(questions: Question[], f: SessionFilters): Question[] {
  return questions.filter((q) => {
    if (f.chapters.length > 0 && !f.chapters.includes(q.chapter)) return false;
    if (f.types.length > 0 && !f.types.includes(q.type)) return false;
    if (f.difficulties.length > 0 && !f.difficulties.includes(q.difficulty)) return false;
    if (f.answeredOnly && q.answer === null) return false;
    if (f.excludeIds?.includes(q.id)) return false;
    return true;
  });
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface BuildOptions extends SessionFilters {
  count: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
}

export function buildSession(questions: Question[], opts: BuildOptions): SessionItem[] {
  let pool = filterQuestions(questions, opts);
  if (opts.shuffleQuestions) pool = shuffle(pool);
  if (opts.count > 0 && opts.count < pool.length) pool = pool.slice(0, opts.count);
  return pool.map((q) => {
    const options = q.type === "single" && q.options.length > 0 ? (opts.shuffleOptions ? shuffle(q.options) : [...q.options]) : [];
    const correctIndex = options.indexOf(q.options[q.answer ?? -1]);
    return {
      question: q,
      options,
      correctIndex: q.type === "single" ? correctIndex : -1,
      selectedIndex: null,
      flagged: false,
    };
  });
}

export function correctnessLabel(correct: boolean | null): string {
  if (correct === true) return "Đúng";
  if (correct === false) return "Sai";
  return "Chưa chấm";
}
