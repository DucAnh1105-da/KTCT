import type { Video, VideoChapter } from "../content/video-types";
import { VIDEO_CHAPTERS, getChapterInfo } from "../content/video-types";
import type { VideoProgressState } from "../types";
import { isWatched, createEmptyVideoProgress } from "./videoProgress";

export type VideoWatchFilter = "all" | "watched" | "unwatched";
export type VideoSortMode = "playlist" | "title" | "unwatched";

export interface VideoLibraryFilters {
  query: string;
  chapter: VideoChapter | "all";
  topic: string;
  watched: VideoWatchFilter;
}

export const DEFAULT_VIDEO_FILTERS: VideoLibraryFilters = {
  query: "",
  chapter: "all",
  topic: "all",
  watched: "all",
};

export const VIDEO_CHAPTER_ORDER: VideoChapter[] = ["1", "2", "3", "4", "5", "6", "unclassified"];

export function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function matchesSearch(video: Video, query: string): boolean {
  const normalized = normalizeSearch(query);
  if (!normalized) return true;
  const chapterLabel = getChapterInfo(video.chapter).label;
  const source = video.source.label;
  return normalizeSearch(
    [video.title, video.channel, chapterLabel, source, video.topics.join(" ")].join(" "),
  ).includes(normalized);
}

export function filterVideos(
  videos: Video[],
  filters: VideoLibraryFilters,
  progress: VideoProgressState,
): Video[] {
  return videos.filter((video) => {
    if (filters.chapter !== "all" && video.chapter !== filters.chapter) return false;
    if (filters.topic !== "all" && !video.topics.includes(filters.topic)) return false;
    if (filters.watched === "watched" && !isWatched(progress, video.id)) return false;
    if (filters.watched === "unwatched" && isWatched(progress, video.id)) return false;
    return matchesSearch(video, filters.query);
  });
}

export function sortVideos(
  videos: Video[],
  mode: VideoSortMode,
  progress: VideoProgressState = createEmptyVideoProgress(),
): Video[] {
  const copy = [...videos];
  const position = (video: Video): number => video.playlistPosition ?? Number.MAX_SAFE_INTEGER;
  if (mode === "title") {
    return copy.sort((a, b) => a.title.localeCompare(b.title, "vi"));
  }
  if (mode === "unwatched") {
    return copy.sort((a, b) => {
      const watchedDifference = Number(isWatched(progress, a.id)) - Number(isWatched(progress, b.id));
      return watchedDifference || position(a) - position(b);
    });
  }
  return copy.sort((a, b) => position(a) - position(b) || a.id.localeCompare(b.id));
}

export function overallStats(videos: Video[], progress: VideoProgressState) {
  const watched = videos.filter((video) => isWatched(progress, video.id)).length;
  const saved = videos.filter((video) => progress.entries[video.id]?.saved === true).length;
  const publicVideos = videos.filter((video) => video.availability === "public");
  return {
    total: videos.length,
    playlistCount: videos.filter((video) => video.inPlaylist).length,
    supplementaryCount: videos.filter((video) => !video.inPlaylist).length,
    publicCount: publicVideos.length,
    unavailableCount: videos.length - publicVideos.length,
    watched,
    unwatched: Math.max(0, videos.length - watched),
    saved,
    totalSeconds: videos.reduce((sum, video) => sum + video.duration, 0),
    watchedPercent: videos.length === 0 ? 0 : (watched / videos.length) * 100,
  };
}

export interface ChapterProgress {
  chapter: VideoChapter;
  label: string;
  short: string;
  total: number;
  watched: number;
  saved: number;
  durationSeconds: number;
  percent: number;
}

export function chapterProgress(videos: Video[], progress: VideoProgressState): ChapterProgress[] {
  return VIDEO_CHAPTER_ORDER.map((chapter) => {
    const items = videos.filter((video) => video.chapter === chapter);
    const watched = items.filter((video) => isWatched(progress, video.id)).length;
    const saved = items.filter((video) => progress.entries[video.id]?.saved === true).length;
    return {
      chapter,
      label: VIDEO_CHAPTERS[chapter].label,
      short: VIDEO_CHAPTERS[chapter].short,
      total: items.length,
      watched,
      saved,
      durationSeconds: items.reduce((sum, video) => sum + video.duration, 0),
      percent: items.length === 0 ? 0 : (watched / items.length) * 100,
    };
  });
}

export function allTopics(videos: Video[]): string[] {
  const topics = new Set<string>();
  for (const video of videos) for (const topic of video.topics) topics.add(topic);
  return [...topics].sort((a, b) => a.localeCompare(b, "vi"));
}

export function groupByChapter(videos: Video[]): Array<{ chapter: VideoChapter; label: string; videos: Video[] }> {
  return VIDEO_CHAPTER_ORDER.map((chapter) => ({
    chapter,
    label: VIDEO_CHAPTERS[chapter].label,
    videos: videos.filter((video) => video.chapter === chapter),
  })).filter((group) => group.videos.length > 0);
}

export function getVideo(videos: Video[], videoId: string): Video | undefined {
  return videos.find((video) => video.id === videoId);
}

export function firstUnwatched(videos: Video[], progress: VideoProgressState): Video | null {
  const ordered = sortVideos(videos, "playlist");
  return ordered.find((video) => video.availability === "public" && !isWatched(progress, video.id)) ?? null;
}

export function getNeighbor(videos: Video[], videoId: string, direction: "previous" | "next"): Video | null {
  const ordered = sortVideos(videos, "playlist");
  const index = ordered.findIndex((video) => video.id === videoId);
  if (index < 0) return null;
  const step = direction === "next" ? 1 : -1;
  for (let cursor = index + step; cursor >= 0 && cursor < ordered.length; cursor += step) {
    if (ordered[cursor].availability === "public") return ordered[cursor];
  }
  return null;
}

export function recentlyPlayed(
  progress: VideoProgressState,
  videos: Video[],
  limit: number = 5,
): Video[] {
  const byId = new Map(videos.map((video) => [video.id, video]));
  return Object.entries(progress.entries)
    .filter(([id, entry]) => entry.lastPlayedAt !== null && byId.has(id))
    .sort((a, b) => (b[1].lastPlayedAt ?? 0) - (a[1].lastPlayedAt ?? 0))
    .slice(0, limit)
    .map(([id]) => byId.get(id)!);
}

export function savedVideos(videos: Video[], progress: VideoProgressState): Video[] {
  return videos.filter((video) => progress.entries[video.id]?.saved === true);
}

export interface RecommendationOptions {
  chapter?: string;
  topic?: string;
  currentId?: string;
  limit?: number;
}

export function recommendVideos(
  videos: Video[],
  progress: VideoProgressState,
  options: RecommendationOptions,
): Video[] {
  const limit = options.limit ?? 3;
  return videos
    .filter((video) => video.availability === "public" && video.id !== options.currentId)
    .map((video) => ({
      video,
      sameChapter: Boolean(options.chapter && video.chapter === options.chapter),
      sameTopic: Boolean(options.topic && video.topics.includes(options.topic)),
      watched: isWatched(progress, video.id),
    }))
    .sort((a, b) => {
      if (a.sameChapter !== b.sameChapter) return a.sameChapter ? -1 : 1;
      if (a.watched !== b.watched) return a.watched ? 1 : -1;
      if (a.sameTopic !== b.sameTopic) return a.sameTopic ? -1 : 1;
      return (a.video.playlistPosition ?? Number.MAX_SAFE_INTEGER) - (b.video.playlistPosition ?? Number.MAX_SAFE_INTEGER);
    })
    .slice(0, limit)
    .map((entry) => entry.video);
}