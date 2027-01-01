import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import type { AppState, Attempt } from "../types";
import { emptyState, recordAttempt, parseImport, loadState, saveState, exportState } from "./storage";
import { createEmptyVideoProgress, toggleSaved, toggleWatched } from "./videoProgress";
import { questionPerformance, overallStats } from "./stats";

function attempt(id: string, correct: boolean): Attempt {
  return {
    id,
    mode: "practice",
    startedAt: 0,
    finishedAt: 1000,
    items: [
      {
        questionId: "Q1",
        selectedIndex: correct ? 0 : 1,
        correctIndex: 0,
        correct,
        selfCorrect: null,
        flagged: false,
      },
    ],
    meta: { chapters: [], types: ["single"], count: 1, timeSec: 1, shuffleOptions: false },
  };
}

function withMemoryStorage() {
  const memory = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => memory.set(key, String(value)),
    },
  });
  return {
    memory,
    restore() {
      if (original) Object.defineProperty(globalThis, "localStorage", original);
      else Reflect.deleteProperty(globalThis, "localStorage");
    },
  };
}

describe("persistent question history", () => {
  it("keeps cumulative counts when the detailed attempt list is capped", () => {
    let state: AppState = {
      ...emptyState(),
      performance: {
        Q1: {
          correctCount: 10,
          wrongCount: 2,
          answeredCount: 12,
          lastWrong: 10,
          firstWrong: 1,
          lastCorrect: 12,
          lastAnsweredAt: 12,
          lastAnswerCorrect: true,
        },
      },
    };
    const originalCorrectCount = state.performance?.Q1.correctCount;
    for (let i = 0; i < 205; i++) state = recordAttempt(state, attempt(`A${i}`, true));
    assert.equal(originalCorrectCount, 10);
    assert.equal(state.attempts.length, 200);
    const history = questionPerformance(state).get("Q1");
    assert.equal(history?.correctCount, 215);
    assert.equal(history?.wrongCount, 2);
    assert.equal(history?.mastered, true);
    assert.equal(history?.lastAnswerCorrect, true);
  });

  it("rebuilds cumulative counters when importing an older backup", () => {
    const oldState = {
      ...emptyState(),
      performance: undefined,
      attempts: [attempt("A1", true), attempt("A2", false)],
    };
    const imported = parseImport(JSON.stringify({ state: oldState }));
    assert.equal(imported?.performance?.Q1.correctCount, 1);
    assert.equal(imported?.performance?.Q1.wrongCount, 1);
    assert.equal(imported?.performance?.Q1.lastAnswerCorrect, true);
  });

  it("migrates the latest answer from an existing history and preserves it beyond attempt truncation", () => {
    const oldState = {
      ...emptyState(),
      performance: {
        Q1: {
          correctCount: 12,
          wrongCount: 3,
          answeredCount: 15,
          lastWrong: 20,
          firstWrong: 2,
          lastCorrect: 30,
        },
      },
      attempts: [],
    };
    const imported = parseImport(JSON.stringify({ state: oldState }));
    assert.equal(imported?.performance?.Q1.lastAnswerCorrect, true);
    assert.equal(overallStats(imported!).accuracy, 100);
  });
});

describe("storage recovery", () => {
  it("recovers the last known good progress snapshot when primary storage is corrupted", () => {
    const memory = new Map<string, string>();
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => memory.set(key, String(value)),
      },
    });
    try {
      const saved: AppState = { ...emptyState(), attempts: [attempt("RECOVER-ME", true)] };
      saveState(saved);
      saveState({ ...saved, settings: { ...saved.settings, dark: true } });
      memory.set("qsp.state.v1", "{corrupted-json");
      const recovered = loadState();
      assert.equal(recovered.attempts[0]?.id, "RECOVER-ME");
    } finally {
      if (original) Object.defineProperty(globalThis, "localStorage", original);
      else Reflect.deleteProperty(globalThis, "localStorage");
    }
  });
});

describe("video progress persistence", () => {
  it("keeps watched/saved state across save/load, export, and import", () => {
    const storage = withMemoryStorage();
    try {
      const base = emptyState();
      let progress = toggleWatched(base.videoProgress ?? createEmptyVideoProgress(), "ktct-001", 100);
      progress = toggleSaved(progress, "ktct-002", 200);
      const state: AppState = { ...base, videoProgress: progress };
      saveState(state);

      const loaded = loadState();
      assert.equal(loaded.videoProgress?.entries["ktct-001"]?.watched, true);
      assert.equal(loaded.videoProgress?.entries["ktct-002"]?.saved, true);

      const exported = JSON.parse(exportState(state)) as { state: AppState };
      assert.equal(exported.state.videoProgress?.entries["ktct-001"]?.watched, true);

      const imported = parseImport(JSON.stringify({ state }));
      assert.equal(imported?.videoProgress?.entries["ktct-001"]?.watched, true);
      assert.equal(imported?.videoProgress?.entries["ktct-002"]?.saved, true);
    } finally {
      storage.restore();
    }
  });

  it("migrates old states without video progress", () => {
    const storage = withMemoryStorage();
    try {
      const oldState = {
        attempts: [],
        cards: {},
        mastered: [],
        settings: { dark: false, immediateFeedback: true },
      } as AppState;
      saveState(oldState);
      assert.deepEqual(loadState().videoProgress, createEmptyVideoProgress());
      const imported = parseImport(JSON.stringify({ state: oldState }));
      assert.deepEqual(imported?.videoProgress, createEmptyVideoProgress());
    } finally {
      storage.restore();
    }
  });
});