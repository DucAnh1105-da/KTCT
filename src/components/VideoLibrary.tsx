import { useEffect, useMemo, useState } from "react";
import { Badge, Card, EmptyState, Progress, StatCard } from "./ui";
import { getChapterInfo, type Video } from "../content/video-types";
import { videoPlaylist } from "../content/videos";
import type { VideoProgressState } from "../types";
import { formatDuration, formatShortDuration } from "../lib/format";
import {
  DEFAULT_VIDEO_FILTERS,
  allTopics,
  chapterProgress,
  filterVideos,
  firstUnwatched,
  getNeighbor,
  getVideo,
  groupByChapter,
  overallStats,
  recommendVideos,
  recentlyPlayed,
  savedVideos,
  sortVideos,
  type VideoSortMode,
} from "../lib/videoLibrary";
import { isSaved, isWatched } from "../lib/videoProgress";

interface VideoLibraryProps {
  videos: Video[];
  progress: VideoProgressState;
  focusChapter?: string;
  onToggleWatched: (videoId: string) => void;
  onToggleSaved: (videoId: string) => void;
  onMarkPlayed: (videoId: string) => void;
  onPracticeChapter: (chapter: string) => void;
  requestVideoId?: string | null;
  requestNonce?: number;
  onOpenChapterNotes: (chapter: string) => void;
}

function MiniVideoList({
  title,
  videos,
  progress,
  onPlay,
}: {
  title: string;
  videos: Video[];
  progress: VideoProgressState;
  onPlay: (videoId: string) => void;
}) {
  if (videos.length === 0) return null;
  return (
    <div className="video-mini-section">
      <h4>{title}</h4>
      <div className="video-mini-list">
        {videos.map((video) => (
          <button key={video.id} type="button" className="video-mini-item" onClick={() => onPlay(video.id)}>
            <img src={video.thumbnail} alt="" loading="lazy" />
            <span>
              <strong>{video.title}</strong>
              <small>
                {getChapterInfo(video.chapter).short} · {formatShortDuration(video.duration)}
              </small>
            </span>
            <Badge tone={isWatched(progress, video.id) ? "good" : "neutral"}>
              {isWatched(progress, video.id) ? "Đã xem" : "Chưa xem"}
            </Badge>
          </button>
        ))}
      </div>
    </div>
  );
}

function VideoCard({
  video,
  progress,
  selected,
  onPlay,
  onToggleWatched,
  onToggleSaved,
  onOpenChapterNotes,
}: {
  video: Video;
  progress: VideoProgressState;
  selected: boolean;
  onPlay: (videoId: string) => void;
  onToggleWatched: (videoId: string) => void;
  onToggleSaved: (videoId: string) => void;
  onOpenChapterNotes: (chapter: string) => void;
}) {
  const watched = isWatched(progress, video.id);
  const saved = isSaved(progress, video.id);
  return (
    <article className={`video-card ${selected ? "is-active" : ""}`}>
      <button type="button" className="video-card-main" onClick={() => onPlay(video.id)}>
        <span className="video-thumb">
          <img src={video.thumbnail} alt="" loading="lazy" />
          <span className="video-duration">{formatShortDuration(video.duration)}</span>
          {!video.inPlaylist && <span className="video-source-tag">Bổ sung</span>}
          {video.availability !== "public" && <span className="video-source-tag is-warn">Không khả dụng</span>}
        </span>
        <span className="video-card-body">
          <span className="video-topline">
            <Badge>#{video.playlistPosition ?? "—"}</Badge>
            <Badge>{getChapterInfo(video.chapter).short}</Badge>
            {watched && <Badge tone="good">Đã xem</Badge>}
            {saved && <Badge tone="info">Đã lưu</Badge>}
          </span>
          <span className="video-title">{video.title}</span>
          <span className="video-channel">{video.channel}</span>
          <span className="video-topics">
            {video.topics.slice(0, 3).map((topic) => (
              <em key={topic}>{topic}</em>
            ))}
            {video.topics.length > 3 && <em>+{video.topics.length - 3}</em>}
          </span>
        </span>
      </button>
      <div className="video-card-actions">
        <button
          type="button"
          className={`ghost-btn small ${watched ? "is-active" : ""}`}
          onClick={() => onToggleWatched(video.id)}
        >
          {watched ? "Bỏ đã xem" : "Đánh dấu đã xem"}
        </button>
        <button
          type="button"
          className={`ghost-btn small ${saved ? "is-active" : ""}`}
          onClick={() => onToggleSaved(video.id)}
        >
          {saved ? "Bỏ lưu sau" : "Lưu để xem sau"}
        </button>
        {video.chapter !== "unclassified" && (
          <button type="button" className="ghost-btn small" onClick={() => onOpenChapterNotes(video.chapter)}>
            Ghi chú
          </button>
        )}
      </div>
    </article>
  );
}

function VideoPlayer({
  video,
  progress,
  previous,
  next,
  recommendations,
  onClose,
  onNavigate,
  onPlay,
  onPracticeChapter,
  onToggleWatched,
  onToggleSaved,
}: {
  video: Video;
  progress: VideoProgressState;
  previous: Video | null;
  next: Video | null;
  recommendations: Video[];
  onClose: () => void;
  onNavigate: (direction: "previous" | "next") => void;
  onPlay: (videoId: string) => void;
  onPracticeChapter: (chapter: string) => void;
  onToggleWatched: (videoId: string) => void;
  onToggleSaved: (videoId: string) => void;
}) {
  const watched = isWatched(progress, video.id);
  const saved = isSaved(progress, video.id);
  return (
    <Card id="video-player" className="video-player-card">
      <div className="player-head">
        <div>
          <div className="eyebrow">
            Đang phát · #{video.playlistPosition ?? "Video bổ sung"}
          </div>
          <h2>{video.title}</h2>
          <div className="player-meta">
            <span>{video.channel}</span>
            <span>{formatShortDuration(video.duration)}</span>
            <span>{getChapterInfo(video.chapter).short}</span>
            {!video.inPlaylist && <Badge tone="info">Video bổ sung</Badge>}
          </div>
          <div className="video-topic-row">
            {video.topics.map((topic) => (
              <Badge key={topic}>{topic}</Badge>
            ))}
          </div>
        </div>
        <div className="player-actions">
          <a className="ghost-btn" href={video.url} target="_blank" rel="noreferrer">
            Mở trên YouTube ↗
          </a>
          <button type="button" className="ghost-btn" onClick={() => onPracticeChapter(video.chapter)}>
            {video.chapter === "unclassified" ? "Làm câu hỏi" : "Làm câu hỏi ôn tập"}
          </button>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>

      <div className="video-frame-wrap player-frame">
        {video.availability === "public" ? (
          <iframe
            key={video.id}
            src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0&modestbranding=1&autoplay=1`}
            title={`Phát video: ${video.title}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <div className="video-unavailable">
            <h3>Video không còn khả dụng</h3>
            <p>
              YouTube không cung cấp nội dung này cho phiên bản hiện tại. Bạn có thể mở link trên
              YouTube để kiểm tra hoặc chọn một bài giảng khác.
            </p>
            <a className="primary-btn" href={video.url} target="_blank" rel="noreferrer">
              Mở trên YouTube ↗
            </a>
          </div>
        )}
      </div>

      <div className="player-controls">
        <button type="button" className="ghost-btn" onClick={() => onNavigate("previous")} disabled={!previous}>
          ← Video trước
        </button>
        <span className="player-position">
          {previous ? "Đang xem trong danh sách" : "Đầu danh sách"}
          {next ? " · có video tiếp theo" : " · không có video tiếp theo"}
        </span>
        <button type="button" className="ghost-btn" onClick={() => onNavigate("next")} disabled={!next}>
          Video tiếp theo →
        </button>
      </div>

      <div className="player-status">
        <div className="player-status-main">
          <Badge tone={watched ? "good" : "neutral"}>{watched ? "Đã xem" : "Chưa xem"}</Badge>
          <Badge tone={saved ? "info" : "neutral"}>{saved ? "Đã lưu sau" : "Chưa lưu"}</Badge>
          <span className="muted-note">
            {watched
              ? "Tiến độ được lưu thủ công trong trình duyệt."
              : "Mở trình phát không tự động đánh dấu đã xem."}
          </span>
        </div>
        <div className="player-status-actions">
          <button
            type="button"
            className={`ghost-btn small ${watched ? "is-active" : ""}`}
            onClick={() => onToggleWatched(video.id)}
          >
            {watched ? "Bỏ đánh dấu đã xem" : "Đánh dấu đã xem"}
          </button>
          <button
            type="button"
            className={`ghost-btn small ${saved ? "is-active" : ""}`}
            onClick={() => onToggleSaved(video.id)}
          >
            {saved ? "Bỏ lưu sau" : "Lưu để xem sau"}
          </button>
        </div>
      </div>

      {recommendations.length > 0 && (
        <div className="video-recommendations">
          <div className="card-head">
            <h3>Gợi ý học tiếp</h3>
            <Badge>{recommendations.length} video</Badge>
          </div>
          <div className="video-mini-list">
            {recommendations.map((item) => (
              <button key={item.id} type="button" className="video-mini-item" onClick={() => onPlay(item.id)}>
                <img src={item.thumbnail} alt="" loading="lazy" />
                <span>
                  <strong>{item.title}</strong>
                  <small>
                    {getChapterInfo(item.chapter).short} · {formatShortDuration(item.duration)}
                  </small>
                </span>
                <Badge tone={isWatched(progress, item.id) ? "good" : "neutral"}>
                  {isWatched(progress, item.id) ? "Đã xem" : "Chưa xem"}
                </Badge>
              </button>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

export default function VideoLibrary({
  videos,
  progress,
  focusChapter,
  onToggleWatched,
  onToggleSaved,
  onMarkPlayed,
  onPracticeChapter,
  requestVideoId,
  requestNonce,
  onOpenChapterNotes,
}: VideoLibraryProps) {
  const [filters, setFilters] = useState(DEFAULT_VIDEO_FILTERS);
  const [sort, setSort] = useState<VideoSortMode>("playlist");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);

  const filtered = useMemo(
    () => sortVideos(filterVideos(videos, filters, progress), sort, progress),
    [videos, filters, progress, sort],
  );
  const groups = useMemo(() => groupByChapter(filtered), [filtered]);
  const stats = overallStats(videos, progress);
  const rows = chapterProgress(videos, progress);
  const topics = useMemo(() => allTopics(videos), [videos]);
  const recent = useMemo(() => recentlyPlayed(progress, videos, 5), [progress, videos]);
  const saved = useMemo(() => savedVideos(videos, progress), [videos, progress]);
  const continueVideo = firstUnwatched(videos, progress);
  const selected = selectedId ? getVideo(videos, selectedId) ?? null : null;
  const previous = selected ? getNeighbor(videos, selected.id, "previous") : null;
  const next = selected ? getNeighbor(videos, selected.id, "next") : null;
  const recommendations = useMemo(() => {
    if (!selected) return [];
    return recommendVideos(videos, progress, {
      chapter: focusChapter ?? selected.chapter,
      topic: selected.topics[0],
      currentId: selected.id,
      limit: 3,
    });
  }, [videos, progress, selected, focusChapter]);

  useEffect(() => {
    if (!requestVideoId) return;
    setFilters(DEFAULT_VIDEO_FILTERS);
    setSort("playlist");
    setSelectedId(requestVideoId);
    setPlayerOpen(true);
    onMarkPlayed(requestVideoId);
    const timer = window.setTimeout(() => {
      document.getElementById("video-player")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => window.clearTimeout(timer);
    // The request identity is intentionally the dependency; progress updates
    // should not reopen or reset the library.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestVideoId, requestNonce]);

  const play = (videoId: string) => {
    setSelectedId(videoId);
    setPlayerOpen(true);
    onMarkPlayed(videoId);
  };

  const navigate = (direction: "previous" | "next") => {
    if (!selected) return;
    const target = getNeighbor(videos, selected.id, direction);
    if (target) play(target.id);
  };

  const updateFilter = <K extends keyof typeof filters>(key: K, value: (typeof filters)[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_VIDEO_FILTERS);
    setSort("playlist");
  };

  const chapterOptions = ["1", "2", "3", "4", "5", "6", "unclassified"] as const;

  return (
    <div className="video-library">
      <div className="video-library-intro">
        <div>
          <div className="eyebrow">Thư viện video bài giảng</div>
          <h3>{videoPlaylist.videoCount} video playlist + {videoPlaylist.supplementaryCount} video bổ sung</h3>
          <p>
            Metadata được lấy trực tiếp từ YouTube (ID, tiêu đề, kênh, thời lượng, thumbnail, thứ tự).
            Chương chỉ được gán khi metadata nêu rõ; video chưa đủ căn cứ nằm ở mục “Chưa phân loại”.
          </p>
        </div>
        <div className="video-library-actions">
          <a className="primary-btn" href={videoPlaylist.url} target="_blank" rel="noreferrer">
            Mở playlist trên YouTube ↗
          </a>
        </div>
      </div>

      <div className="stat-grid video-stats">
        <StatCard
          label="Tổng số video"
          value={stats.total}
          hint={`${stats.playlistCount} playlist + ${stats.supplementaryCount} bổ sung`}
        />
        <StatCard label="Đã xem" value={stats.watched} hint={`${Math.round(stats.watchedPercent)}% số video`} tone="good" />
        <StatCard label="Chưa xem" value={stats.unwatched} hint="Chưa được đánh dấu" />
        <StatCard
          label="Tổng thời lượng"
          value={formatDuration(stats.totalSeconds)}
          hint="Độ dài gốc từ YouTube"
        />
      </div>

      <div className="video-progress-grid">
        <Card className="video-progress-card">
          <div className="card-head">
            <h2>Tiến độ theo chương</h2>
            <Badge>{stats.watched}/{stats.total} đã xem</Badge>
          </div>
          <div className="video-chapter-progress">
            {rows.map((row) => (
              <div className="video-chapter-progress-row" key={row.chapter}>
                <div className="video-chapter-progress-top">
                  <span>{row.short}</span>
                  <span>
                    {row.watched}/{row.total} · {formatShortDuration(row.durationSeconds)}
                  </span>
                </div>
                <Progress value={row.watched} max={Math.max(1, row.total)} />
              </div>
            ))}
          </div>
          <p className="muted-note">
            Chương 1 chưa có video trong playlist hiện tại. Video “Chưa phân loại” vẫn được tính riêng.
          </p>
        </Card>

        <Card className="video-quick-card">
          <div className="card-head">
            <h2>Học tiếp & lưu trữ</h2>
            <Badge>{stats.saved} đã lưu</Badge>
          </div>
          <div className="video-quick-actions">
            <button
              type="button"
              className="primary-btn"
              disabled={!continueVideo}
              onClick={() => continueVideo && play(continueVideo.id)}
            >
              {continueVideo ? "Học tiếp" : "Đã xem hết video khả dụng"}
            </button>
            <button type="button" className="ghost-btn" onClick={() => updateFilter("watched", "unwatched")}>
              Chưa xem ({stats.unwatched})
            </button>
            <button type="button" className="ghost-btn" onClick={resetFilters}>
              Xem toàn bộ
            </button>
          </div>
          {continueVideo && (
            <div className="video-continue-card">
              <div>
                <span>Bài tiếp theo theo thứ tự playlist</span>
                <strong>{continueVideo.title}</strong>
                <small>
                  {getChapterInfo(continueVideo.chapter).short} · {formatShortDuration(continueVideo.duration)}
                </small>
              </div>
              <button type="button" className="ghost-btn small" onClick={() => play(continueVideo.id)}>
                Phát
              </button>
            </div>
          )}
          <MiniVideoList title="Video học gần đây" videos={recent} progress={progress} onPlay={play} />
          <MiniVideoList title="Đã lưu để xem sau" videos={saved} progress={progress} onPlay={play} />
          <p className="muted-note">
            Tiến độ lưu trong localStorage theo cơ chế `qsp.state.v1`. Dùng “Xuất/Nhập dữ liệu” ở trang
            Thống kê để sao lưu toàn bộ, gồm tiến độ video.
          </p>
        </Card>
      </div>

      {selected && playerOpen ? (
        <VideoPlayer
          video={selected}
          progress={progress}
          previous={previous}
          next={next}
          recommendations={recommendations}
          onClose={() => setPlayerOpen(false)}
          onNavigate={navigate}
          onPlay={play}
          onPracticeChapter={onPracticeChapter}
          onToggleWatched={(id) => onToggleWatched(id)}
          onToggleSaved={(id) => onToggleSaved(id)}
        />
      ) : (
        <Card className="player-empty-card">
          <EmptyState
            title="Chọn một bài giảng để phát"
            hint="Trình phát chỉ tạo iframe khi bạn chọn video. Mở trang hoặc xem danh sách không tự phát video."
          />
        </Card>
      )}

      <Card className="video-library-card">
        <div className="card-head">
          <div>
            <h2>Danh sách video</h2>
            <p className="muted-note">Theo thứ tự playlist gốc, nhóm theo chương.</p>
          </div>
          <Badge>{filtered.length}/{videos.length}</Badge>
        </div>

        <div className="video-filter-grid">
          <label className="field span-2">
            <span>Tìm bài giảng</span>
            <input
              value={filters.query}
              onChange={(event) => updateFilter("query", event.target.value)}
              placeholder="Tên bài, kênh, chủ đề..."
            />
          </label>
          <label className="field">
            <span>Chương</span>
            <select
              value={filters.chapter}
              onChange={(event) => updateFilter("chapter", event.target.value as typeof filters.chapter)}
            >
              <option value="all">Tất cả chương</option>
              {chapterOptions.map((chapter) => (
                <option key={chapter} value={chapter}>
                  {getChapterInfo(chapter).short}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Chủ đề</span>
            <select
              value={filters.topic}
              onChange={(event) => updateFilter("topic", event.target.value)}
            >
              <option value="all">Tất cả chủ đề</option>
              {topics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Trạng thái</span>
            <select
              value={filters.watched}
              onChange={(event) => updateFilter("watched", event.target.value as typeof filters.watched)}
            >
              <option value="all">Tất cả</option>
              <option value="watched">Đã xem</option>
              <option value="unwatched">Chưa xem</option>
            </select>
          </label>
          <label className="field">
            <span>Sắp xếp</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as VideoSortMode)}>
              <option value="playlist">Thứ tự playlist</option>
              <option value="title">Tiêu đề A-Z</option>
              <option value="unwatched">Chưa xem trước</option>
            </select>
          </label>
          <div className="video-filter-actions">
            <button type="button" className="ghost-btn" onClick={resetFilters}>
              Đặt lại
            </button>
            <span className="filter-count">{filtered.length} video</span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="Không có video nào khớp bộ lọc"
            hint="Thử đổi từ khóa, chương hoặc xóa bộ lọc."
          />
        ) : (
          <div className="video-group-list">
            {groups.map((group) => (
              <section className="video-group" key={group.chapter}>
                <header className="video-group-head">
                  <div>
                    <div className="eyebrow">{getChapterInfo(group.chapter).short}</div>
                    <h3>{group.label}</h3>
                  </div>
                  <div className="video-group-meta">
                    <span>{group.videos.length} video</span>
                    <span>{group.videos.filter((video) => isWatched(progress, video.id)).length} đã xem</span>
                    {group.chapter === "unclassified" && <span>Chưa gán chương</span>}
                  </div>
                </header>
                {group.chapter === "unclassified" && (
                  <p className="video-unclassified-note">
                    Các video này chưa có đủ metadata để gán chương. Có thể xem trước và phân loại thủ công
                    khi cần.
                  </p>
                )}
                <div className="video-grid">
                  {group.videos.map((video) => (
                    <VideoCard
                      key={video.id}
                      video={video}
                      progress={progress}
                      selected={selectedId === video.id && playerOpen}
                      onPlay={play}
                      onToggleWatched={onToggleWatched}
                      onToggleSaved={onToggleSaved}
                      onOpenChapterNotes={onOpenChapterNotes}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}