import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import type { AppState, Attempt, Question } from "../types";
import { chapterStats, isMasteredByPerformance, overallStats, questionPerformance } from "./stats";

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

function answerAttempt(id: string, finishedAt: number, questionId: string, correct: boolean): Attempt {
  return {
    id, mode: "practice", startedAt: finishedAt - 1000, finishedAt,
    items: [{ questionId, selectedIndex: correct ? 0 : 1, correctIndex: 0, correct, selfCorrect: null, flagged: false }],
    meta: { chapters: [], types: ["single"], count: 1, timeSec: 1, shuffleOptions: false },
  };
}

describe("mastery criteria", () => {
  it("requires at least six graded answers and correct count greater than or equal to wrong count", () => {
    assert.equal(isMasteredByPerformance(2, 2, 4), false);
    assert.equal(isMasteredByPerformance(2, 3, 5), false);
    assert.equal(isMasteredByPerformance(3, 3, 6), true);
    assert.equal(isMasteredByPerformance(4, 2, 6), true);
    assert.equal(isMasteredByPerformance(5, 1, 6), true);
  });

  it("does not mark questions with more wrong than correct answers as mastered", () => {
    assert.equal(isMasteredByPerformance(2, 4, 6), false);
    assert.equal(isMasteredByPerformance(3, 4, 7), false);
  });

  it("calculates per-question history from attempts", () => {
    const result = questionPerformance(stateWith(3, 3)).get("Q1");
    assert.equal(result?.correctCount, 3);
    assert.equal(result?.wrongCount, 3);
    assert.equal(result?.answeredCount, 6);
    assert.equal(result?.mastered, true);
  });
});

describe("latest-answer accuracy", () => {
  it("counts only the most recent graded result for each question", () => {
    const state: AppState = {
      ...stateWith(0, 0),
      attempts: [
        answerAttempt("new-q1", 4000, "Q1", true),
        answerAttempt("old-q1", 3000, "Q1", false),
        answerAttempt("q2", 2000, "Q2", false),
      ],
    };
    const overall = overallStats(state);
    assert.equal(overall.answeredItems, 2);
    assert.equal(overall.correct, 1);
    assert.equal(overall.wrong, 1);
    assert.equal(overall.accuracy, 50);
  });

  it("uses the latest result in chapter accuracy and excludes unanswered questions", () => {
    const state: AppState = {
      ...stateWith(0, 0),
      attempts: [
        answerAttempt("new", 4000, "Q1", true),
        answerAttempt("old", 3000, "Q1", false),
        answerAttempt("other", 2000, "Q2", false),
      ],
    };
    const questions = [
      { id: "Q1", chapter: "1" },
      { id: "Q2", chapter: "1" },
      { id: "Q3", chapter: "1" },
    ] as unknown as Question[];
    const chapter = chapterStats(state, questions)[0];
    assert.equal(chapter.total, 3);
    assert.equal(chapter.answered, 2);
    assert.equal(chapter.correct, 1);
    assert.equal(chapter.wrong, 1);
    assert.equal(chapter.accuracy, 50);
  });
});
