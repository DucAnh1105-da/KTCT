import type { AppState, Attempt, CardState } from "../types";
import { reviewCard } from "./spaced";

const KEY = "qsp.state.v1";

export function emptyState(): AppState {
  return { attempts: [], cards: {}, mastered: [], settings: { dark: false, immediateFeedback: true } };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as AppState;
    return { ...emptyState(), ...parsed, settings: { ...emptyState().settings, ...parsed.settings } };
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
  const cards: Record<string, CardState> = { ...state.cards };
  for (const it of attempt.items) {
    const prev = cards[it.questionId] ?? { ease: 2.5, interval: 0, reps: 0, lapses: 0, lastSeen: null, due: null };
    const { card } = reviewCard(prev, it.correct);
    cards[it.questionId] = card;
  }
  return { ...state, attempts, cards };
}

export function updateCard(state: AppState, questionId: string, correct: boolean | null): AppState {
  const prev = state.cards[questionId] ?? { ease: 2.5, interval: 0, reps: 0, lapses: 0, lastSeen: null, due: null };
  const { card } = reviewCard(prev, correct);
  return { ...state, cards: { ...state.cards, [questionId]: card } };
}

export function clearProgress(state: AppState): AppState {
  return { ...state, attempts: [], cards: {}, mastered: [] };
}

export function exportState(state: AppState): string {
  return JSON.stringify({ app: "quiz-study-platform", version: 1, exportedAt: new Date().toISOString(), state }, null, 1);
}

export function parseImport(raw: string): AppState | null {
  try {
    const obj = JSON.parse(raw) as { state?: AppState } | AppState;
    const state = ("state" in obj ? obj.state : obj) as AppState;
    if (!state || !Array.isArray(state.attempts)) return null;
    return { ...emptyState(), ...state, settings: { ...emptyState().settings, ...state.settings } };
  } catch {
    return null;
  }
}
