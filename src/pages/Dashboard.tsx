import { Card, PageHeader, Progress, StatCard, Badge } from "../components/ui";
import { useStore } from "../context";
import { buildWrongEntries, chapterStats, dueCount, overallStats } from "../lib/stats";
import { formatDateTime, formatDuration, percent } from "../lib/format";
import { summarizeAttempt } from "../lib/scoring";

export default function Dashboard() {
  const { state, questions } = useStore();
  const overall = overallStats(state);
  const chapters = chapterStats(state, questions);
  const wrong = buildWrongEntries(state);
  const due = dueCount(state);
  const recent = state.attempts.slice(0, 5);
  const recentScores = recent.map((a) => ({ a, score: summarizeAttempt(a) }));

  const wrongQuestions = [...wrong.entries()]
    .sort((a, b) => b[1].wrongCount - a[1].wrongCount)
    .slice(0, 5)
    .map(([id, v]) => ({ id, ...v, q: questions.find((q) => q.id === id) }));

  return (
    <div>
      <PageHeader
        eyebrow="Tổng quan"
        title="Dashboard ôn tập"
        subtitle="Theo dõi tiến độ, câu cần ôn lại và những câu còn yếu. Toàn bộ số liệu lấy từ ngân hàng và lịch sử làm bài trong trình duyệt."
      />

      <div className="stat-grid">
        <StatCard label="Tổng câu hỏi" value={questions.length.toLocaleString("vi-VN")} hint={`${questions.filter((q) => q.type === "essay").length} câu tự luận`} />
        <StatCard label="Đã làm" value={overall.answeredItems.toLocaleString("vi-VN")} hint={`${overall.attempts} lượt làm`} />
        <StatCard label="Tỷ lệ đúng" value={percent(overall.accuracy)} tone={overall.accuracy !== null && overall.accuracy >= 70 ? "good" : overall.accuracy !== null && overall.accuracy < 50 ? "bad" : "neutral"} hint="Theo số câu đã trả lời có đáp án" />
        <StatCard label="Cần ôn lại" value={due} hint="Câu hết hạn hoặc từng sai" tone={due > 0 ? "warn" : "good"} />
        <StatCard label="Ngân hàng câu sai" value={wrong.size} hint="Ưu tiên câu sai nhiều lần" tone="bad" />
      </div>

      <div className="grid-2">
        <Card>
          <div className="card-head">
            <h2>Tiến độ theo chương</h2>
            <Badge tone="info">{chapters.length} chương</Badge>
          </div>
          <div className="chapter-list">
            {chapters.map((c) => (
              <div key={c.chapter} className="chapter-row">
                <div className="chapter-top">
                  <span>Chương {c.chapter}</span>
                  <span>{c.answered}/{c.total} câu đã làm</span>
                </div>
                <Progress value={c.answered} max={c.total} />
                {c.accuracy !== null && <div className="chapter-sub">Tỷ lệ đúng: {percent(c.accuracy)}</div>}
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="card-head">
            <h2>Cần ôn / câu sai nhiều</h2>
            <Badge tone="warn">{due} câu đến hạn</Badge>
          </div>
          {wrongQuestions.length === 0 ? (
            <div className="empty compact">
              <div className="empty-icon">✓</div>
              <h3>Chưa có câu nào được ghi là sai</h3>
              <p>Hãy làm một bài luyện tập để bắt đầu xây dựng ngân hàng câu sai.</p>
            </div>
          ) : (
            <div className="wrong-list">
              {wrongQuestions.map((w) => (
                <div key={w.id} className="wrong-item">
                  <div>
                    <div className="wrong-q">{w.q?.question ?? w.id}</div>
                    <div className="wrong-meta">{w.wrongCount} lần sai · lần cuối {formatDateTime(w.lastWrong)}</div>
                  </div>
                  <a className="ghost-btn small" href={`#/bank?q=${encodeURIComponent(w.id)}`}>Xem</a>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <div className="card-head">
          <h2>Lượt làm gần đây</h2>
          <a className="ghost-btn small" href="#/stats">Thống kê chi tiết</a>
        </div>
        {recent.length === 0 ? (
          <div className="empty compact">
            <div className="empty-icon">◷</div>
            <h3>Chưa có lượt làm bài nào</h3>
            <p>Bắt đầu với <a className="inline-link" href="#/practice">chế độ luyện tập</a> hoặc <a className="inline-link" href="#/exam">thi thử</a>.</p>
          </div>
        ) : (
          <div className="attempt-list">
            {recentScores.map(({ a, score }) => (
              <div key={a.id} className="attempt-row">
                <div>
                  <div className="attempt-title">{a.mode === "exam" ? "Thi thử" : "Luyện tập"} · {a.items.length} câu</div>
                  <div className="attempt-meta">{formatDateTime(a.finishedAt)} · {formatDuration((a.finishedAt - a.startedAt) / 1000)}</div>
                </div>
                <div className="attempt-score">{score.percent !== null ? `${Math.round(score.percent)}%` : "—"}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
