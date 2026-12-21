import type { AppState, Question } from "../types";

export interface QuestionPerformance {
  questionId: string;
  correctCount: number;
  wrongCount: number;
  answeredCount: number;
  lastWrong: number;
  firstWrong: number;
  lastCorrect: number | null;
  lastAnsweredAt: number;
  lastAnswerCorrect: boolean | null;
  mastered: boolean;
}

export const MASTERY_MIN_ANSWERS = 6;

/** Nắm vững theo tiêu chí người dùng: số lần đúng bằng số lần sai, tối thiểu 6 lượt. */
export function isMasteredByPerformance(correctCount: number, wrongCount: number, answeredCount: number): boolean {
  return answeredCount >= MASTERY_MIN_ANSWERS
    && correctCount > 0
    && correctCount === wrongCount
    && correctCount + wrongCount === answeredCount;
}

function latestAnswers(state: AppState): Map<string, boolean> {
  const latest = new Map<string, { at: number; correct: boolean }>();
  for (const [id, history] of Object.entries(state.performance ?? {})) {
    if (typeof history.lastAnswerCorrect === "boolean") {
      latest.set(id, { at: history.lastAnsweredAt ?? 0, correct: history.lastAnswerCorrect });
    }
  }
  // Attempts are newest-first. They also repair latest-answer data in older saved states.
  for (const attempt of state.attempts) {
    for (const item of attempt.items) {
      if (item.correct !== true && item.correct !== false) continue;
      const current = latest.get(item.questionId);
      if (!current || attempt.finishedAt > current.at) {
        latest.set(item.questionId, { at: attempt.finishedAt, correct: item.correct });
      }
    }
  }
  return new Map([...latest].map(([id, value]) => [id, value.correct]));
}

export function questionPerformance(state: AppState): Map<string, QuestionPerformance> {
  const map = new Map<string, QuestionPerformance>();
  if (state.performance) {
    for (const [questionId, history] of Object.entries(state.performance)) {
      map.set(questionId, { questionId, ...history, mastered: false });
    }
  } else for (const attempt of state.attempts) {
    for (const item of attempt.items) {
      if (item.correct !== true && item.correct !== false) continue;
      const current = map.get(item.questionId) ?? {
        questionId: item.questionId,
        correctCount: 0,
        wrongCount: 0,
        answeredCount: 0,
        lastWrong: 0,
        firstWrong: 0,
        lastCorrect: null,
        lastAnsweredAt: 0,
        lastAnswerCorrect: null,
        mastered: false,
      };
      current.answeredCount += 1;
      if (item.correct) {
        current.correctCount += 1;
        current.lastCorrect = Math.max(current.lastCorrect ?? 0, attempt.finishedAt);
      } else {
        current.wrongCount += 1;
        current.lastWrong = Math.max(current.lastWrong, attempt.finishedAt);
        current.firstWrong = current.firstWrong === 0
          ? attempt.finishedAt
          : Math.min(current.firstWrong, attempt.finishedAt);
      }
      if (current.lastAnsweredAt === 0) {
        current.lastAnsweredAt = attempt.finishedAt;
        current.lastAnswerCorrect = item.correct;
      }
      map.set(item.questionId, current);
    }
  }
  for (const value of map.values()) {
    value.mastered = isMasteredByPerformance(value.correctCount, value.wrongCount, value.answeredCount);
  }
  return map;
}

export interface WrongEntry extends QuestionPerformance {}

export function buildWrongEntries(state: AppState): Map<string, WrongEntry> {
  return new Map(
    [...questionPerformance(state)].filter(([, value]) => value.wrongCount > 0),
  );
}

export function hasAnswer(q: Question): boolean {
  return q.answer !== null;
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
  for (const [questionId, correct] of latestAnswers(state)) {
    const q = qmap.get(questionId);
    if (!q) continue;
    const cur = byChapter.get(q.chapter)!;
    cur.answered += 1;
    if (correct) cur.correct += 1;
    else cur.wrong += 1;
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
  const latest = [...latestAnswers(state).values()];
  const answeredItems = latest.length;
  const correct = latest.filter(Boolean).length;
  const wrong = answeredItems - correct;
  let timeSec = 0;
  for (const a of state.attempts) {
    timeSec += Math.max(0, Math.round((a.finishedAt - a.startedAt) / 1000));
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
