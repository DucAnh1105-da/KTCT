import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { videoPlaylist, videos } from "./videos";
import type { Video } from "./video-types";

interface SnapshotVideo {
  playlistPosition: number | null;
  youtubeId: string;
  title: string;
  durationSeconds: number;
}

interface Snapshot {
  playlist: { id: string; title: string; url: string; videoCount: number; fetchedAt: string };
  videos: SnapshotVideo[];
  supplementary: SnapshotVideo[];
}

const snapshot = JSON.parse(
  readFileSync(fileURLToPath(new URL("../../reports/video-library-snapshot.json", import.meta.url)), "utf8"),
) as Snapshot;

const playlistVideos = videos.filter((video) => video.inPlaylist);
const supplementaryVideos = videos.filter((video) => !video.inPlaylist);

describe("video playlist data", () => {
  it("contains every video from the source playlist in the original order", () => {
    assert.equal(videoPlaylist.videoCount, 84);
    assert.equal(videoPlaylist.videoCount, snapshot.videos.length);
    assert.equal(playlistVideos.length, 84);
    assert.deepEqual(
      playlistVideos.map((video) => video.playlistPosition),
      snapshot.videos.map((video) => video.playlistPosition),
    );
    assert.deepEqual(
      playlistVideos.map((video) => video.youtubeId),
      snapshot.videos.map((video) => video.youtubeId),
    );
    assert.deepEqual(
      playlistVideos.map((video) => video.duration),
      snapshot.videos.map((video) => video.durationSeconds),
    );
  });

  it("keeps the separate supplementary video out of the playlist order", () => {
    assert.equal(videoPlaylist.supplementaryCount, 1);
    assert.equal(supplementaryVideos.length, 1);
    assert.equal(supplementaryVideos[0]?.playlistPosition, null);
    assert.equal(supplementaryVideos[0]?.source.kind, "supplementary");
    assert.equal(supplementaryVideos.some((video) => video.inPlaylist), false);
  });

  it("has no duplicate ids, YouTube ids, or playlist positions", () => {
    const ids = new Set<string>();
    const youtubeIds = new Set<string>();
    const positions = new Set<number>();
    for (const video of videos) {
      assert.equal(ids.has(video.id), false, `duplicate id ${video.id}`);
      ids.add(video.id);
      assert.equal(youtubeIds.has(video.youtubeId), false, `duplicate YouTube id ${video.youtubeId}`);
      youtubeIds.add(video.youtubeId);
      if (video.playlistPosition !== null) {
        assert.equal(positions.has(video.playlistPosition), false, `duplicate position ${video.playlistPosition}`);
        positions.add(video.playlistPosition);
      }
    }
  });

  it("uses valid YouTube URLs, thumbnails, and metadata types", () => {
    const youtubeIdPattern = /^[A-Za-z0-9_-]{11}$/;
    for (const video of videos) {
      assert.match(video.youtubeId, youtubeIdPattern);
      assert.equal(video.url, `https://www.youtube.com/watch?v=${video.youtubeId}`);
      assert.ok(video.thumbnail.startsWith("https://i.ytimg.com/vi/"));
      assert.ok(Number.isInteger(video.duration) && video.duration > 0);
      assert.ok(["vi", "en"].includes(video.language));
      assert.equal(video.verified, true);
      assert.equal(video.availability, "public");
      assert.equal(video.verifiedAt, videoPlaylist.fetchedAt);
      assert.ok(video.title.length > 0);
      assert.ok(video.channel.length > 0);
      assert.equal(video.source.kind, video.inPlaylist ? "playlist" : "supplementary");
      if (video.inPlaylist) {
        assert.equal(video.source.playlistId, videoPlaylist.id);
        assert.equal(video.source.playlistUrl, videoPlaylist.url);
        assert.ok(video.playlistPosition !== null);
      } else {
        assert.equal(video.playlistPosition, null);
      }
    }
  });

  it("classifies only when there is evidence and leaves the rest unclassified", () => {
    const validChapters = new Set(["1", "2", "3", "4", "5", "6", "unclassified"]);
    for (const video of videos) {
      assert.ok(validChapters.has(video.chapter), `bad chapter on ${video.id}`);
      assert.ok(video.classificationNote.length > 0);
      if (video.chapter === "unclassified") {
        assert.deepEqual(video.topics, []);
      } else {
        assert.ok(video.topics.length > 0, `${video.id} needs topics`);
      }
    }
    assert.ok(playlistVideos.some((video) => video.chapter !== "unclassified"));
    assert.ok(playlistVideos.some((video) => video.chapter === "unclassified"));
  });

  it("covers chapters 1-6 in the chapter report even when a chapter has no videos", async () => {
    const { chapterProgress } = await import("../lib/videoLibrary");
    const { createEmptyVideoProgress } = await import("../lib/videoProgress");
    const rows = chapterProgress(videos, createEmptyVideoProgress());
    assert.deepEqual(
      rows.map((row) => row.chapter),
      ["1", "2", "3", "4", "5", "6", "unclassified"],
    );
    assert.equal(rows.find((row) => row.chapter === "1")?.total, 0);
    assert.equal(rows.find((row) => row.chapter === "unclassified")?.total, 6);
    assert.equal(rows.reduce((sum, row) => sum + row.total, 0), videos.length);
  });
});