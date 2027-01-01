export type VideoChapter = "1" | "2" | "3" | "4" | "5" | "6" | "unclassified";

export type VideoAvailability = "public" | "unavailable" | "private" | "members-only" | "upcoming";

export interface VideoSource {
  kind: "playlist" | "supplementary";
  playlistId: string | null;
  playlistUrl: string | null;
  playlistTitle: string | null;
  label: string;
  retrievedAt: string;
}

export interface Video {
  /** Stable local id, independent from the YouTube id. */
  id: string;
  title: string;
  youtubeId: string;
  url: string;
  thumbnail: string;
  channel: string;
  /** Duration in seconds. */
  duration: number;
  /** Position in the source playlist, or null for supplementary videos. */
  playlistPosition: number | null;
  chapter: VideoChapter;
  topics: string[];
  language: string;
  source: VideoSource;
  availability: VideoAvailability;
  verified: boolean;
  verifiedAt: string;
  inPlaylist: boolean;
  classificationNote: string;
}

export interface VideoChapterInfo {
  id: VideoChapter;
  label: string;
  short: string;
}

export const VIDEO_CHAPTERS: Record<VideoChapter, VideoChapterInfo> = {
  "1": {
    id: "1",
    label: "Đối tượng, phương pháp nghiên cứu và chức năng của KTCT Mác – Lênin",
    short: "Chương 1 · Đối tượng và phương pháp",
  },
  "2": {
    id: "2",
    label: "Hàng hóa, thị trường và vai trò của các chủ thể tham gia thị trường",
    short: "Chương 2 · Hàng hóa và thị trường",
  },
  "3": {
    id: "3",
    label: "Giá trị thặng dư trong nền kinh tế thị trường",
    short: "Chương 3 · Giá trị thặng dư",
  },
  "4": {
    id: "4",
    label: "Cạnh tranh và độc quyền trong nền kinh tế thị trường",
    short: "Chương 4 · Cạnh tranh và độc quyền",
  },
  "5": {
    id: "5",
    label: "Kinh tế thị trường định hướng xã hội chủ nghĩa và các quan hệ lợi ích kinh tế ở Việt Nam",
    short: "Chương 5 · KTTT định hướng XHCN",
  },
  "6": {
    id: "6",
    label: "Công nghiệp hóa, hiện đại hóa và hội nhập kinh tế quốc tế của Việt Nam",
    short: "Chương 6 · Công nghiệp hóa và hội nhập",
  },
  unclassified: {
    id: "unclassified",
    label: "Chưa phân loại",
    short: "Chưa phân loại",
  },
};

export function isVideoChapter(value: string): value is VideoChapter {
  return value === "1" || value === "2" || value === "3" || value === "4" || value === "5" || value === "6" || value === "unclassified";
}

export function getChapterInfo(chapter: string): VideoChapterInfo {
  return VIDEO_CHAPTERS[(chapter as VideoChapter)] ?? VIDEO_CHAPTERS.unclassified;
}

export function isClassifiedVideo(video: Video): boolean {
  return video.chapter !== "unclassified";
}