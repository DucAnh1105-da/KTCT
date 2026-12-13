import type { Attempt, AppState, Question } from "../types";

export interface WrongEntry {
  questionId: string;
  wrongCount: number;
  lastWrong: number;
  firstWrong: number;
  lastCorrect: number | null;
}

export function hasAnswer(q: Question): boolean {
  return q.answer !== null || (q.type === "essay" && Boolean(q.solution));
}

export function buildWrongEntries(state: AppState): Map<string, WrongEntry> {
  const map = new Map<string, WrongEntry>();
  for (const a of state.attempts) {
    for (const it of a.items) {
      if (it.correct === false) {
        const prev = map.get(it.questionId);
        if (prev) {
          prev.wrongCount += 1;
          prev.lastWrong = a.finishedAt;
          if (prev.firstWrong === 0) prev.firstWrong = a.finishedAt;
        } else {
          map.set(it.questionId, {
            questionId: it.questionId,
            wrongCount: 1,
            lastWrong: a.finishedAt,
            firstWrong: a.finishedAt,
            lastCorrect: null,
          });
        }
      } else if (it.correct === true) {
        const prev = map.get(it.questionId);
        if (prev) prev.lastCorrect = a.finishedAt;
      }
    }
  }
  return map;
}

export interface ChapterStat {
  chapter: string;
  total: number;
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number | null;
}

export function chapterStats(state: AppState, questions: Question[]): ChapterStat[] {
  const byChapter = new Map<string, { total: number; answered: number; correct: number; wrong: number }>();
  for (const q of questions) {
    const cur = byChapter.get(q.chapter) ?? { total: 0, answered: 0, correct: 0, wrong: 0 };
    cur.total += 1;
    byChapter.set(q.chapter, cur);
  }
  const qmap = new Map(questions.map((q) => [q.id, q]));
  for (const a of state.attempts) {
    for (const it of a.items) {
      const q = qmap.get(it.questionId);
      if (!q) continue;
      const cur = byChapter.get(q.chapter)!;
      if (it.selectedIndex !== null) {
        cur.answered += 1;
        if (it.correct === true) cur.correct += 1;
        else if (it.correct === false) cur.wrong += 1;
      }
    }
  }
  return [...byChapter.entries()]
    .map(([chapter, v]) => ({
      chapter,
      total: v.total,
      answered: v.answered,
      correct: v.correct,
      wrong: v.wrong,
      accuracy: v.answered > 0 ? Math.round((v.correct / v.answered) * 1000) / 10 : null,
    }))
    .sort((a, b) => a.chapter.localeCompare(b.chapter, "vi"));
}

export interface OverallStats {
  attempts: number;
  answeredItems: number;
  correct: number;
  wrong: number;
  accuracy: number | null;
  timeSec: number;
}

export function overallStats(state: AppState): OverallStats {
  let answeredItems = 0;
  let correct = 0;
  let wrong = 0;
  let timeSec = 0;
  for (const a of state.attempts) {
    timeSec += Math.max(0, Math.round((a.finishedAt - a.startedAt) / 1000));
    for (const it of a.items) {
      if (it.selectedIndex === null) continue;
      answeredItems += 1;
      if (it.correct === true) correct += 1;
      else if (it.correct === false) wrong += 1;
    }
  }
  return {
    attempts: state.attempts.length,
    answeredItems,
    correct,
    wrong,
    accuracy: answeredItems > 0 ? Math.round((correct / answeredItems) * 1000) / 10 : null,
    timeSec,
  };
}

export function dueCount(state: AppState): number {
  return Object.values(state.cards).filter((c) => c.due === null || c.due <= Date.now()).length;
}
