import type { CardState } from "../types";

const DAY = 86_400_000;

export const DEFAULT_CARD: CardState = {
  ease: 2.5,
  interval: 0,
  reps: 0,
  lapses: 0,
  lastSeen: null,
  due: null,
};

export interface ReviewResult {
  card: CardState;
  correct: boolean | null;
}

/**
 * SM-2 rút gọn (thuật toán ôn tập lặp ngắn).
 * - Đúng: interval tăng theo ease; lần đầu 1 ngày, lần hai 3 ngày, sau đó nhân ease.
 * - Sai: reset reps/interval, tăng lapses, giảm ease.
 * - Essay/không có đáp án: không đổi lịch ôn (null).
 */
export function reviewCard(prev: CardState, correct: boolean | null, now = Date.now()): ReviewResult {
  if (correct === null) return { card: { ...prev }, correct };
  let card: CardState = { ...prev };
  if (correct) {
    card.reps += 1;
    if (card.reps === 1) card.interval = 1;
    else if (card.reps === 2) card.interval = 3;
    else card.interval = Math.max(1, Math.round(card.interval * card.ease));
    card.due = now + card.interval * DAY;
  } else {
    card.reps = 0;
    card.interval = 0;
    card.lapses += 1;
    card.ease = Math.max(1.3, card.ease - 0.2);
    card.due = now;
  }
  card.lastSeen = now;
  return { card, correct };
}

export function dueCards(cards: Record<string, CardState>, now = Date.now()): string[] {
  return Object.entries(cards)
    .filter(([, c]) => c.due === null || c.due <= now)
    .map(([id]) => id);
}

export function dueSoon(cards: Record<string, CardState>, days = 3, now = Date.now()): string[] {
  const limit = now + days * DAY;
  return Object.entries(cards)
    .filter(([, c]) => c.due !== null && c.due <= limit)
    .map(([id]) => id);
}
