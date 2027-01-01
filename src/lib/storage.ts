import type { AppState, Attempt, CardState, QuestionHistory } from "../types";
import { reviewCard } from "./spaced";
import { createEmptyVideoProgress, normalizeVideoProgress } from "./videoProgress";

const KEY = "qsp.state.v1";
const BACKUP_KEY = `${KEY}.backup`;

function normalizeState(parsed: unknown): AppState | null {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const value = parsed as Partial<AppState>;
  if (!Array.isArray(value.attempts)) return null;
  const base = emptyState();
    return {
      ...base,
      ...value,
      attempts: value.attempts,
      cards: value.cards && typeof value.cards === "object" && !Array.isArray(value.cards) ? value.cards : {},
      mastered: Array.isArray(value.mastered) ? value.mastered : [],
      performance: normalizePerformance(value.performance, value.attempts),
      settings: { ...base.settings, ...(value.settings ?? {}) },
      videoProgress: normalizeVideoProgress(value.videoProgress),
    };
  }

export function emptyState(): AppState {
  return {
    attempts: [],
    cards: {},
    mastered: [],
    performance: {},
    settings: { dark: false, immediateFeedback: true },
    videoProgress: createEmptyVideoProgress(),
  };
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
    if (raw) {
      const recovered = normalizeState(JSON.parse(raw));
      if (recovered) return recovered;
    }
  } catch {
    // Primary storage is malformed or temporarily unavailable; try the last good snapshot.
  }
  try {
    const backup = localStorage.getItem(BACKUP_KEY);
    if (backup) {
      const recovered = normalizeState(JSON.parse(backup));
      if (recovered) return recovered;
    }
  } catch {
    // Keep the app usable even when both stored copies are unreadable.
  }
  return emptyState();
}

export function saveState(state: AppState): void {
  try {
    const current = localStorage.getItem(KEY);
    if (current) {
      try {
        if (normalizeState(JSON.parse(current))) localStorage.setItem(BACKUP_KEY, current);
      } catch {
        // Never replace a known-good backup with malformed primary data.
      }
    }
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
  return { ...state, attempts: [], cards: {}, mastered: [], performance: {}, videoProgress: createEmptyVideoProgress() };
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
          videoProgress: normalizeVideoProgress(state.videoProgress),
        };
  } catch {
    return null;
  }
}
