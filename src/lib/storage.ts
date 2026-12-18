import type { AppState, Attempt, CardState, QuestionHistory } from "../types";
import { reviewCard } from "./spaced";

const KEY = "qsp.state.v1";

export function emptyState(): AppState {
  return { attempts: [], cards: {}, mastered: [], performance: {}, settings: { dark: false, immediateFeedback: true } };
}

function buildQuestionHistory(attempts: Attempt[]): Record<string, QuestionHistory> {
  const history: Record<string, QuestionHistory> = {};
  for (const attempt of attempts) {
    for (const item of attempt.items) {
      if (item.correct !== true && item.correct !== false) continue;
      const current = history[item.questionId] ?? {
        correctCount: 0, wrongCount: 0, answeredCount: 0, lastWrong: 0,
        firstWrong: 0, lastCorrect: null, lastAnsweredAt: 0, lastAnswerCorrect: null,
      };
      current.answeredCount += 1;
      if (item.correct) {
        current.correctCount += 1;
        current.lastCorrect = Math.max(current.lastCorrect ?? 0, attempt.finishedAt);
      } else {
        current.wrongCount += 1;
        current.lastWrong = Math.max(current.lastWrong, attempt.finishedAt);
        current.firstWrong = current.firstWrong === 0 ? attempt.finishedAt : Math.min(current.firstWrong, attempt.finishedAt);
      }
      // Attempts are stored newest-first, so the first graded answer is the latest one.
      if (current.lastAnsweredAt === 0) {
        current.lastAnsweredAt = attempt.finishedAt;
        current.lastAnswerCorrect = item.correct;
      }
      history[item.questionId] = current;
    }
  }
  return history;
}

function normalizePerformance(
  saved: Record<string, QuestionHistory> | undefined,
  attempts: Attempt[],
): Record<string, QuestionHistory> {
  const rebuilt = buildQuestionHistory(attempts);
  const result: Record<string, QuestionHistory> = {};
  for (const [id, value] of Object.entries(saved ?? {})) {
    const latestFromTimestamps = (value.lastCorrect ?? 0) > value.lastWrong
      ? true
      : value.lastWrong > (value.lastCorrect ?? 0)
        ? false
        : null;
    result[id] = {
      ...value,
      lastAnsweredAt: value.lastAnsweredAt ?? Math.max(value.lastCorrect ?? 0, value.lastWrong),
      lastAnswerCorrect: value.lastAnswerCorrect ?? latestFromTimestamps,
    };
  }
  for (const [id, latest] of Object.entries(rebuilt)) {
    const current = result[id];
    if (!current) {
      result[id] = latest;
    } else if (latest.lastAnsweredAt > current.lastAnsweredAt || current.lastAnswerCorrect === null) {
      current.lastAnsweredAt = latest.lastAnsweredAt;
      current.lastAnswerCorrect = latest.lastAnswerCorrect;
    }
  }
  return result;
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as AppState;
    return {
      ...emptyState(),
      ...parsed,
      performance: normalizePerformance(parsed.performance, parsed.attempts ?? []),
      settings: { ...emptyState().settings, ...parsed.settings },
    };
  } catch {
    return emptyState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Trình duyệt có thể chặn localStorage (chế độ riêng tư); app vẫn chạy trong RAM.
  }
}

export function recordAttempt(state: AppState, attempt: Attempt): AppState {
  const attempts = [attempt, ...state.attempts].slice(0, 200);
  const previousPerformance = state.performance ?? buildQuestionHistory(state.attempts);
  const performance: Record<string, QuestionHistory> = Object.fromEntries(
    Object.entries(previousPerformance).map(([id, history]) => [id, { ...history }]),
  );
  for (const item of attempt.items) {
    if (item.correct !== true && item.correct !== false) continue;
    const current = performance[item.questionId] ?? {
      correctCount: 0, wrongCount: 0, answeredCount: 0, lastWrong: 0,
      firstWrong: 0, lastCorrect: null, lastAnsweredAt: 0, lastAnswerCorrect: null,
    };
    current.answeredCount += 1;
    if (item.correct) {
      current.correctCount += 1;
      current.lastCorrect = Math.max(current.lastCorrect ?? 0, attempt.finishedAt);
    } else {
      current.wrongCount += 1;
      current.lastWrong = Math.max(current.lastWrong, attempt.finishedAt);
      current.firstWrong = current.firstWrong === 0 ? attempt.finishedAt : Math.min(current.firstWrong, attempt.finishedAt);
    }
    current.lastAnsweredAt = attempt.finishedAt;
    current.lastAnswerCorrect = item.correct;
    performance[item.questionId] = current;
  }
  const cards: Record<string, CardState> = { ...state.cards };
  for (const it of attempt.items) {
    const prev = cards[it.questionId] ?? { ease: 2.5, interval: 0, reps: 0, lapses: 0, lastSeen: null, due: null };
    const { card } = reviewCard(prev, it.correct);
    cards[it.questionId] = card;
  }
  return { ...state, attempts, cards, performance };
}

export function updateCard(state: AppState, questionId: string, correct: boolean | null): AppState {
  const prev = state.cards[questionId] ?? { ease: 2.5, interval: 0, reps: 0, lapses: 0, lastSeen: null, due: null };
  const { card } = reviewCard(prev, correct);
  return { ...state, cards: { ...state.cards, [questionId]: card } };
}

export function clearProgress(state: AppState): AppState {
  return { ...state, attempts: [], cards: {}, mastered: [], performance: {} };
}

export function exportState(state: AppState): string {
  return JSON.stringify({ app: "quiz-study-platform", version: 1, exportedAt: new Date().toISOString(), state }, null, 1);
}

export function parseImport(raw: string): AppState | null {
  try {
    const obj = JSON.parse(raw) as { state?: AppState } | AppState;
    const state = ("state" in obj ? obj.state : obj) as AppState;
    if (!state || !Array.isArray(state.attempts)) return null;
    return {
      ...emptyState(),
      ...state,
      performance: normalizePerformance(state.performance, state.attempts ?? []),
      settings: { ...emptyState().settings, ...state.settings },
    };
  } catch {
    return null;
  }
}
