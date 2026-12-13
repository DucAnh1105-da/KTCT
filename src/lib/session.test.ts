import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import type { Question } from "../types";
import { buildSession, filterQuestions } from "./session";

function q(id: string, answer: number, chapter = "1", extra: Partial<Question> = {}): Question {
  return {
    id,
    sourceId: "S",
    chapter,
    chapterLabel: `Chương ${chapter}`,
    topic: "Chương 1",
    type: "single",
    difficulty: "nhận biết",
    question: `Câu ${id}?`,
    options: ["A", "B", "C", "D"],
    answer,
    explanation: "",
    solution: null,
    source: { name: "Test", page: null, url: null },
    verified: true,
    requiresReview: false,
    answerStatus: "co_dap_an",
    code: null,
    ...extra,
  };
}

describe("session builder", () => {
  it("lọc theo chương và chỉ câu có đáp án", () => {
    const qs = [q("A", 0, "1"), q("B", 1, "2"), q("C", 0, "2")];
    const filtered = filterQuestions(qs, {
      chapters: ["2"], types: [], difficulties: [], answeredOnly: true,
    });
    assert.deepEqual(filtered.map((x) => x.id), ["B", "C"]);
  });

  it("giới hạn số câu và trộn phương án mà vẫn giữ đúng đáp án", () => {
    const qs = Array.from({ length: 50 }, (_, i) => q(`Q${i}`, i % 4));
    const session = buildSession(qs, {
      chapters: [], types: [], difficulties: [], answeredOnly: false,
      count: 10, shuffleQuestions: true, shuffleOptions: true,
    });
    assert.equal(session.length, 10);
    for (const it of session) {
      assert.equal(it.options[it.correctIndex], it.question.options[it.question.answer!]);
    }
  });

  it("essay không có phương án", () => {
    const session = buildSession([q("E", 0, "1", { type: "essay", options: [] })], {
      chapters: [], types: ["essay"], difficulties: [], answeredOnly: false,
      count: 0, shuffleQuestions: false, shuffleOptions: false,
    });
    assert.deepEqual(session[0].options, []);
    assert.equal(session[0].correctIndex, -1);
  });
});
