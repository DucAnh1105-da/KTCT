import type { VideoProgressEntry, VideoProgressState } from "../types";

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function createEmptyVideoProgress(): VideoProgressState {
  return { version: 1, entries: {} };
}

export function normalizeVideoProgress(raw: unknown): VideoProgressState {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return createEmptyVideoProgress();
  const entriesRaw = (raw as { entries?: unknown }).entries;
  if (!entriesRaw || typeof entriesRaw !== "object" || Array.isArray(entriesRaw)) {
    return createEmptyVideoProgress();
  }
  const entries: Record<string, VideoProgressEntry> = {};
  for (const [id, value] of Object.entries(entriesRaw as Record<string, unknown>)) {
    if (!id || !value || typeof value !== "object" || Array.isArray(value)) continue;
    const entry = value as Partial<VideoProgressEntry>;
    entries[id] = {
      watched: entry.watched === true,
      saved: entry.saved === true,
      lastPlayedAt: isFiniteNumber(entry.lastPlayedAt) ? entry.lastPlayedAt : null,
      updatedAt: isFiniteNumber(entry.updatedAt) ? entry.updatedAt : 0,
    };
  }
  return { version: 1, entries };
}

export function getVideoEntry(progress: VideoProgressState, videoId: string): VideoProgressEntry {
  return progress.entries[videoId] ?? { watched: false, saved: false, lastPlayedAt: null, updatedAt: 0 };
}

export function isWatched(progress: VideoProgressState, videoId: string): boolean {
  return getVideoEntry(progress, videoId).watched;
}

export function isSaved(progress: VideoProgressState, videoId: string): boolean {
  return getVideoEntry(progress, videoId).saved;
}

export function updateVideoEntry(
  progress: VideoProgressState,
  videoId: string,
  patch: Partial<Omit<VideoProgressEntry, "updatedAt">>,
  now: number = Date.now(),
): VideoProgressState {
  const current = getVideoEntry(progress, videoId);
  const entry: VideoProgressEntry = {
    ...current,
    ...patch,
    watched: patch.watched ?? current.watched,
    saved: patch.saved ?? current.saved,
    lastPlayedAt: patch.lastPlayedAt === undefined ? current.lastPlayedAt : patch.lastPlayedAt,
    updatedAt: now,
  };
  return { version: 1, entries: { ...progress.entries, [videoId]: entry } };
}

export function toggleWatched(progress: VideoProgressState, videoId: string, now: number = Date.now()): VideoProgressState {
  return updateVideoEntry(progress, videoId, { watched: !getVideoEntry(progress, videoId).watched }, now);
}

export function toggleSaved(progress: VideoProgressState, videoId: string, now: number = Date.now()): VideoProgressState {
  return updateVideoEntry(progress, videoId, { saved: !getVideoEntry(progress, videoId).saved }, now);
}

/** Records that the user opened/played a video. It never implies "watched". */
export function markPlayed(progress: VideoProgressState, videoId: string, now: number = Date.now()): VideoProgressState {
  return updateVideoEntry(progress, videoId, { lastPlayedAt: now }, now);
}

export function watchedVideoIds(progress: VideoProgressState): string[] {
  return Object.entries(progress.entries)
    .filter(([, entry]) => entry.watched)
    .map(([id]) => id);
}

export function savedVideoIds(progress: VideoProgressState): string[] {
  return Object.entries(progress.entries)
    .filter(([, entry]) => entry.saved)
    .map(([id]) => id);
}

export function hasVideoProgress(progress: VideoProgressState): boolean {
  return Object.keys(progress.entries).length > 0;
}

export function resetVideoProgress(): VideoProgressState {
  return createEmptyVideoProgress();
}