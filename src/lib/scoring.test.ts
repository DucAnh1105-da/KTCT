import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import type { Question, SessionItem } from "../types";
import { attemptFromItems, isCorrect, scoreItems, summarizeAttempt } from "./scoring";

function q(over: Partial<Question>): Question {
  return {
    id: "Q1",
    sourceId: "S",
    chapter: "1",
    chapterLabel: "Chương 1",
    topic: "Chương 1",
    type: "single",
    difficulty: "nhận biết",
    question: "Câu hỏi?",
    options: ["A", "B", "C", "D"],
    answer: 1,
    explanation: "",
    solution: null,
    source: { name: "Test", page: 1, url: null },
    verified: true,
    requiresReview: false,
    answerStatus: "co_dap_an",
    code: null,
    ...over,
  };
}

function item(over: Partial<SessionItem>): SessionItem {
  return {
    question: q({}),
    options: ["A", "B", "C", "D"],
    correctIndex: 1,
    selectedIndex: null,
    flagged: false,
    ...over,
  };
}

describe("scoring", () => {
  it("xác định đúng/sai/chưa trả lời", () => {
    assert.equal(isCorrect(item({ selectedIndex: 1 })), true);
    assert.equal(isCorrect(item({ selectedIndex: 0 })), false);
    assert.equal(isCorrect(item({ selectedIndex: null })), null);
  });

  it("chỉ chấm các câu có đáp án", () => {
    const items = [
      item({ selectedIndex: 1 }),
      item({ selectedIndex: 0 }),
      item({ selectedIndex: null }),
      item({ question: q({ type: "essay", options: [] }), correctIndex: -1, selectedIndex: 0 }),
    ];
    const s = scoreItems(items);
    assert.equal(s.total, 4);
    assert.equal(s.answered, 3);
    assert.equal(s.correct, 1);
    assert.equal(s.percent, 50);
  });

  it("tự nhật ký attempt và tóm tắt", () => {
    const items = [item({ selectedIndex: 1 }), item({ selectedIndex: 0 })];
    const a = attemptFromItems("practice", items, 1000, 2000, {
      chapters: ["1"], types: ["single"], count: 2, timeSec: 1, shuffleOptions: false,
    });
    assert.equal(a.items.length, 2);
    assert.equal(a.items[0].correct, true);
    assert.equal(summarizeAttempt(a).percent, 50);
  });
});
