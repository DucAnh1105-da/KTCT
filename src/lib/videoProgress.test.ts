import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import {
  createEmptyVideoProgress,
  getVideoEntry,
  isWatched,
  isSaved,
  markPlayed,
  normalizeVideoProgress,
  resetVideoProgress,
  savedVideoIds,
  toggleSaved,
  toggleWatched,
  watchedVideoIds,
} from "./videoProgress";

describe("video progress", () => {
  it("normalizes empty and invalid storage to a safe empty state", () => {
    assert.deepEqual(normalizeVideoProgress(null), createEmptyVideoProgress());
    assert.deepEqual(normalizeVideoProgress({}), createEmptyVideoProgress());
    assert.deepEqual(normalizeVideoProgress({ entries: [] }), createEmptyVideoProgress());
    assert.deepEqual(normalizeVideoProgress({ entries: { bad: "nope" } }), createEmptyVideoProgress());
  });

  it("keeps valid entries and sanitizes bad values", () => {
    const normalized = normalizeVideoProgress({
      entries: {
        "v1": { watched: true, saved: false, lastPlayedAt: 123, updatedAt: 10 },
        "v2": { watched: "yes", saved: 1, lastPlayedAt: "later", updatedAt: null },
      },
    });
    assert.equal(normalized.entries.v1.watched, true);
    assert.equal(normalized.entries.v1.lastPlayedAt, 123);
    assert.equal(normalized.entries.v2.watched, false);
    assert.equal(normalized.entries.v2.saved, false);
    assert.equal(normalized.entries.v2.lastPlayedAt, null);
    assert.equal(normalized.entries.v2.updatedAt, 0);
  });

  it("toggles watched and saved independently and never implies watched from a play", () => {
    let progress = createEmptyVideoProgress();
    progress = toggleWatched(progress, "v1", 100);
    assert.equal(isWatched(progress, "v1"), true);
    assert.equal(isSaved(progress, "v1"), false);
    assert.equal(progress.entries.v1?.lastPlayedAt, null);
    progress = markPlayed(progress, "v2", 200);
    assert.equal(isWatched(progress, "v2"), false);
    assert.equal(progress.entries.v2?.lastPlayedAt, 200);
    progress = toggleWatched(progress, "v1", 300);
    assert.equal(isWatched(progress, "v1"), false);
    progress = toggleSaved(progress, "v2", 400);
    assert.equal(isSaved(progress, "v2"), true);
    assert.deepEqual(watchedVideoIds(progress), []);
    assert.deepEqual(savedVideoIds(progress), ["v2"]);
  });

  it("preserves unrelated entries and resets cleanly", () => {
    let progress = toggleWatched(createEmptyVideoProgress(), "v1", 100);
    progress = toggleSaved(progress, "v2", 200);
    assert.equal(getVideoEntry(progress, "v3").watched, false);
    assert.equal(getVideoEntry(progress, "v3").updatedAt, 0);
    progress = toggleWatched(progress, "v3", 300);
    assert.equal(progress.entries.v1?.watched, true);
    assert.equal(progress.entries.v2?.saved, true);
    assert.deepEqual(resetVideoProgress(), createEmptyVideoProgress());
  });
});