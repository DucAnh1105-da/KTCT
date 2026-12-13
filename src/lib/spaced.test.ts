import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { DEFAULT_CARD, reviewCard } from "./spaced";

const NOW = 1_700_000_000_000;

describe("spaced repetition", () => {
  it("lần đầu đúng: 1 ngày", () => {
    const { card } = reviewCard(DEFAULT_CARD, true, NOW);
    assert.equal(card.reps, 1);
    assert.equal(card.interval, 1);
    assert.equal(card.due, NOW + 86_400_000);
  });

  it("lần hai đúng: 3 ngày", () => {
    const first = reviewCard(DEFAULT_CARD, true, NOW).card;
    const second = reviewCard(first, true, NOW + 10_000).card;
    assert.equal(second.interval, 3);
  });

  it("sai: reset và đến hạn ngay", () => {
    const { card } = reviewCard(DEFAULT_CARD, false, NOW);
    assert.equal(card.reps, 0);
    assert.equal(card.interval, 0);
    assert.equal(card.lapses, 1);
    assert.equal(card.due, NOW);
  });

  it("essay/không có đáp án không đổi lịch", () => {
    const { card } = reviewCard(DEFAULT_CARD, null, NOW);
    assert.deepEqual(card, DEFAULT_CARD);
  });
});
