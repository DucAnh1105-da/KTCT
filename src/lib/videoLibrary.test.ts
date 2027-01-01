import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import type { Video, VideoSource } from "../content/video-types";
import { createEmptyVideoProgress, markPlayed, toggleSaved, toggleWatched } from "./videoProgress";
import {
  DEFAULT_VIDEO_FILTERS,
  chapterProgress,
  filterVideos,
  firstUnwatched,
  getNeighbor,
  groupByChapter,
  overallStats,
  recommendVideos,
  recentlyPlayed,
  savedVideos,
  sortVideos,
} from "./videoLibrary";

function video(overrides: Partial<Video>): Video {
  const source: VideoSource = overrides.source ?? {
    kind: "playlist",
    playlistId: "PLTEST",
    playlistUrl: "https://www.youtube.com/playlist?list=PLTEST",
    playlistTitle: "Test playlist",
    label: "Playlist chính",
    retrievedAt: "2027-01-01T00:00:00.000Z",
  };
  return {
    id: overrides.id ?? "test-1",
    title: overrides.title ?? "Video",
    youtubeId: overrides.youtubeId ?? "abcdefghijk",
    url: overrides.url ?? "https://www.youtube.com/watch?v=abcdefghijk",
    thumbnail: overrides.thumbnail ?? "https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg",
    channel: overrides.channel ?? "Test channel",
    duration: overrides.duration ?? 600,
    playlistPosition: overrides.playlistPosition !== undefined ? overrides.playlistPosition : 1,
    chapter: overrides.chapter ?? "2",
    topics: overrides.topics ?? ["Chủ đề"],
    language: "vi",
    source,
    availability: overrides.availability ?? "public",
    verified: true,
    verifiedAt: "2027-01-01T00:00:00.000Z",
    inPlaylist: overrides.inPlaylist ?? true,
    classificationNote: overrides.classificationNote ?? "Metadata nêu rõ Chương 2.",
  };
}

const samples: Video[] = [
  video({ id: "v1", title: "Hàng hóa và thị trường", playlistPosition: 1, chapter: "2", topics: ["Hàng hóa", "Thị trường"] }),
  video({ id: "v2", title: "Quy luật giá trị", playlistPosition: 2, chapter: "2", topics: ["Quy luật giá trị"] }),
  video({ id: "v3", title: "Giá trị thặng dư", playlistPosition: 3, chapter: "3", topics: ["Giá trị thặng dư"] }),
  video({ id: "v4", title: "Độc quyền", playlistPosition: 4, chapter: "4", topics: ["Độc quyền"], availability: "unavailable" }),
  video({ id: "v5", title: "KTTT định hướng XHCN", playlistPosition: 5, chapter: "5", topics: ["KTTT XHCN"] }),
  video({ id: "v6", title: "Video bổ sung hội nhập", playlistPosition: null, chapter: "6", topics: ["Hội nhập"], inPlaylist: false, source: { kind: "supplementary", playlistId: null, playlistUrl: null, playlistTitle: null, label: "Video bổ sung", retrievedAt: "2027-01-01T00:00:00.000Z" } }),
];

describe("video library filtering and sorting", () => {
  it("filters by chapter, topic, search, and watch state", () => {
    const progress = toggleWatched(createEmptyVideoProgress(), "v2");
    assert.deepEqual(filterVideos(samples, { ...DEFAULT_VIDEO_FILTERS, chapter: "2" }, progress).map((v) => v.id), ["v1", "v2"]);
    assert.deepEqual(filterVideos(samples, { ...DEFAULT_VIDEO_FILTERS, topic: "Quy luật giá trị" }, progress).map((v) => v.id), ["v2"]);
    assert.deepEqual(filterVideos(samples, { ...DEFAULT_VIDEO_FILTERS, query: "gia tri" }, progress).map((v) => v.id), ["v2", "v3"]);
    assert.deepEqual(filterVideos(samples, { ...DEFAULT_VIDEO_FILTERS, watched: "watched" }, progress).map((v) => v.id), ["v2"]);
    assert.deepEqual(filterVideos(samples, { ...DEFAULT_VIDEO_FILTERS, watched: "unwatched" }, progress).map((v) => v.id), ["v1", "v3", "v4", "v5", "v6"]);
  });

  it("sorts by playlist, title, and unwatched first", () => {
    const progress = toggleWatched(createEmptyVideoProgress(), "v2");
    assert.deepEqual(sortVideos(samples, "playlist", progress).map((v) => v.id), ["v1", "v2", "v3", "v4", "v5", "v6"]);
    assert.deepEqual(sortVideos(samples, "title", progress).map((v) => v.id), ["v4", "v3", "v1", "v5", "v2", "v6"]);
    assert.deepEqual(sortVideos(samples, "unwatched", progress).map((v) => v.id), ["v1", "v3", "v4", "v5", "v6", "v2"]);
  });

  it("computes per-chapter progress and totals", () => {
    let progress = toggleWatched(createEmptyVideoProgress(), "v2");
    progress = toggleSaved(progress, "v3");
    const rows = chapterProgress(samples, progress);
    const ch2 = rows.find((row) => row.chapter === "2")!;
    assert.equal(ch2.total, 2);
    assert.equal(ch2.watched, 1);
    assert.equal(ch2.saved, 0);
    assert.equal(ch2.percent, 50);
    assert.equal(rows.find((row) => row.chapter === "3")!.saved, 1);
    assert.equal(rows.find((row) => row.chapter === "1")!.total, 0);
    assert.equal(rows.reduce((sum, row) => sum + row.total, 0), samples.length);
    const overall = overallStats(samples, progress);
    assert.equal(overall.total, 6);
    assert.equal(overall.watched, 1);
    assert.equal(overall.saved, 1);
    assert.equal(overall.unavailableCount, 1);
    assert.equal(overall.playlistCount, 5);
    assert.equal(overall.supplementaryCount, 1);
  });

  it("groups videos by chapter and picks the next public video", () => {
    const groups = groupByChapter(samples);
    assert.deepEqual(groups.map((group) => group.chapter), ["2", "3", "4", "5", "6"]);
    assert.equal(getNeighbor(samples, "v2", "next")?.id, "v3");
    assert.equal(getNeighbor(samples, "v3", "previous")?.id, "v2");
    assert.equal(getNeighbor(samples, "v5", "next")?.id, "v6");
    assert.equal(getNeighbor(samples, "v6", "next"), null);
    assert.equal(getNeighbor(samples, "v4", "previous")?.id, "v3");
  });

  it("recommends unwatched videos from the same chapter first", () => {
    const progress = toggleWatched(createEmptyVideoProgress(), "v2");
    const recommendations = recommendVideos(samples, progress, { chapter: "2", currentId: "v1", limit: 3 });
    assert.deepEqual(recommendations.map((video) => video.id), ["v2", "v3", "v5"]);
  });

  it("tracks recent plays and saved videos without implying watched", () => {
    let progress = createEmptyVideoProgress();
    progress = markPlayed(progress, "v5", 200);
    progress = markPlayed(progress, "v1", 100);
    assert.deepEqual(recentlyPlayed(progress, samples, 2).map((video) => video.id), ["v5", "v1"]);
    assert.equal(progress.entries.v1?.watched, false);
    progress = toggleSaved(progress, "v3", 300);
    assert.deepEqual(savedVideos(samples, progress).map((video) => video.id), ["v3"]);
    assert.equal(firstUnwatched(samples, progress)?.id, "v1");
  });
});