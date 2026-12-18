import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import type { AppState, Attempt } from "../types";
import { isMasteredByPerformance, questionPerformance } from "./stats";

function stateWith(correct: number, wrong: number): AppState {
  const items: Attempt["items"] = [
    ...Array.from({ length: correct }, () => ({ questionId: "Q1", selectedIndex: 0, correctIndex: 0, correct: true, selfCorrect: null, flagged: false })),
    ...Array.from({ length: wrong }, () => ({ questionId: "Q1", selectedIndex: 1, correctIndex: 0, correct: false, selfCorrect: null, flagged: false })),
  ];
  return {
    attempts: items.map((item, index) => ({
      id: `A${index}`, mode: "practice", startedAt: index * 1000, finishedAt: (index + 1) * 1000,
      items: [item], meta: { chapters: [], types: ["single"], count: 1, timeSec: 1, shuffleOptions: false },
    })),
    cards: {}, mastered: [], settings: { dark: false, immediateFeedback: true },
  };
}

describe("mastery criteria", () => {
  it("requires at least five graded answers", () => {
    assert.equal(isMasteredByPerformance(4, 0, 4), false);
    assert.equal(isMasteredByPerformance(5, 0, 5), true);
  });

  it("requires a correct-to-wrong ratio of at least five to one", () => {
    assert.equal(isMasteredByPerformance(5, 1, 6), true);
    assert.equal(isMasteredByPerformance(9, 2, 11), false);
    assert.equal(isMasteredByPerformance(10, 2, 12), true);
  });

  it("calculates per-question history from attempts", () => {
    const result = questionPerformance(stateWith(10, 2)).get("Q1");
    assert.equal(result?.correctCount, 10);
    assert.equal(result?.wrongCount, 2);
    assert.equal(result?.answeredCount, 12);
    assert.equal(result?.mastered, true);
  });
});
