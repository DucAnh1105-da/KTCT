import type { Attempt, SessionItem } from "../types";

export function isCorrect(item: SessionItem): boolean | null {
  if (item.question.type === "essay") return null;
  if (item.selectedIndex === null || item.correctIndex < 0) return null;
  return item.selectedIndex === item.correctIndex;
}

export interface Score {
  correct: number;
  answered: number;
  total: number;
  score: number | null;
  percent: number | null;
}

export function scoreItems(items: SessionItem[]): Score {
  const answered = items.filter((i) => i.selectedIndex !== null).length;
  const correct = items.filter((i) => isCorrect(i) === true).length;
  const gradable = items.filter((i) => i.selectedIndex !== null && i.question.type !== "essay" && i.correctIndex >= 0).length;
  const score = gradable > 0 ? Math.round((correct / gradable) * 1000) / 10 : null;
  const percent = gradable > 0 ? Math.round((correct / gradable) * 100) : null;
  return { correct, answered, total: items.length, score, percent };
}

export function attemptFromItems(mode: "practice" | "exam", items: SessionItem[], startedAt: number, finishedAt: number, meta: Attempt["meta"]): Attempt {
  return {
    id: `ATT-${startedAt}-${Math.random().toString(36).slice(2, 8)}`,
    mode,
    startedAt,
    finishedAt,
    items: items.map((i) => ({
      questionId: i.question.id,
      selectedIndex: i.selectedIndex,
      correctIndex: i.correctIndex,
      correct: isCorrect(i),
      selfCorrect: null,
      flagged: i.flagged,
    })),
    meta,
  };
}

export function summarizeAttempt(a: Attempt): Score {
  const answered = a.items.filter((i) => i.selectedIndex !== null).length;
  const correct = a.items.filter((i) => i.correct === true).length;
  const gradable = a.mode === "practice"
    ? a.items.filter((i) => i.selectedIndex !== null && i.correctIndex >= 0).length
    : a.items.filter((i) => i.correctIndex >= 0).length;
  return {
    correct,
    answered,
    total: a.items.length,
    score: gradable > 0 ? Math.round((correct / gradable) * 1000) / 10 : null,
    percent: gradable > 0 ? Math.round((correct / gradable) * 100) : null,
  };
}
