import { useMemo, useState } from "react";
import { Card, PageHeader, Badge, EmptyState } from "../components/ui";
import { useStore } from "../context";
import { buildWrongEntries } from "../lib/stats";
import { formatDateTime } from "../lib/format";

export default function Wrong() {
  const { state, questions } = useStore();
  const [filter, setFilter] = useState("all");
  const performance = useMemo(() => buildWrongEntries(state), [state]);
  const qmap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const all = [...performance.values()];
  const items = all
    .map((stats) => ({ ...stats, q: qmap.get(stats.questionId) }))
    .filter((item) => item.q !== undefined)
    .sort((a, b) => b.wrongCount - a.wrongCount || a.correctCount - b.correctCount);
  const mastered = items.filter((item) => item.mastered);
  const active = items.filter((item) => !item.mastered);
  const visible = active.filter((item) => {
    if (filter === "wrong2") return item.wrongCount >= 2;
    if (filter === "recent") return item.lastWrong >= Date.now() - 7 * 24 * 60 * 60 * 1000;
    return true;
  });
  const repeatedCount = active.filter((item) => item.wrongCount >= 2).length;

  return (
    <div>
      <PageHeader
        eyebrow="Ôn tập có trọng tâm"
        title="Câu hỏi sai và cần củng cố"
        subtitle={`${active.length} câu từng sai chưa đạt tiêu chí nắm vững. Ưu tiên ${repeatedCount} câu sai từ 2 lần trở lên.`}
      />

      <div className="stat-grid">
        <Card className="stat-card">
          <div className="stat-label">Câu chưa nắm vững</div>
          <div className="stat-value">{active.length}</div>
          <div className="stat-hint">Đã từng trả lời sai, chưa đạt ngưỡng</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-label">Sai nhiều lần</div>
          <div className="stat-value">{repeatedCount}</div>
          <div className="stat-hint">Sai ít nhất 2 lần</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-label">Đã nắm vững</div>
          <div className="stat-value">{mastered.length}</div>
          <div className="stat-hint">Số lần đúng lớn hơn hoặc bằng số lần sai, tối thiểu 6 lượt</div>
        </Card>
      </div>

      <Card>
        <div className="filter-actions">
          <label className="check">
            Lọc:
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">Tất cả câu chưa nắm vững</option>
              <option value="wrong2">Sai 2 lần trở lên</option>
              <option value="recent">Sai trong 7 ngày</option>
            </select>
          </label>
          <a className="primary-btn small" href="#/practice?source=wrong">Ôn tập câu sai nhiều lần ({repeatedCount})</a>
        </div>
        <div className="muted-box">
          <b>Tiêu chí nắm vững:</b> số lần trả lời đúng phải lớn hơn hoặc bằng số lần trả lời sai và có ít nhất 6 lượt được chấm. Ví dụ: 3 đúng/3 sai, 4 đúng/2 sai hoặc 5 đúng/1 sai. Câu chưa đủ 6 lượt hoặc có số lần sai nhiều hơn số lần đúng sẽ chưa được công nhận.
        </div>
        {visible.length === 0 ? (
          <EmptyState title="Không có câu nào trong danh sách này" hint="Chúc mừng hoặc hãy làm thêm bài luyện tập." />
        ) : (
          <div className="wrong-table">
            {visible.map((w) => (
              <div key={w.questionId} className="wrong-table-row">
                <div className="wrong-table-main">
                  <div className="wrong-head">
                    <Badge tone="bad">{w.wrongCount} lần sai</Badge>
                    <span>{w.questionId}</span>
                    <Badge tone="good">{w.correctCount} lần đúng</Badge>
                  </div>
                  <div className="wrong-q">{w.q?.question}</div>
                  <div className="wrong-meta">
                    Đúng/Sai: {w.correctCount}/{w.wrongCount} · Tổng {w.answeredCount} lượt · Sai gần nhất: {formatDateTime(w.lastWrong)} · {w.q?.chapterLabel}
                  </div>
                </div>
                <div className="wrong-table-actions">
                  <a className="ghost-btn small" href={`#/bank?q=${encodeURIComponent(w.questionId)}`}>Xem chi tiết</a>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {mastered.length > 0 && (
        <Card>
          <div className="card-head">
            <h2>Câu đã nắm vững</h2>
            <Badge tone="good">{mastered.length} câu</Badge>
          </div>
          <div className="wrong-table">
            {mastered.map((w) => (
              <div key={w.questionId} className="wrong-table-row">
                <div className="wrong-table-main">
                  <div className="wrong-head"><Badge tone="good">Đã nắm vững</Badge><span>{w.questionId}</span></div>
                  <div className="wrong-q">{w.q?.question}</div>
                  <div className="wrong-meta">Đúng/Sai: {w.correctCount}/{w.wrongCount} · {w.answeredCount} lượt</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
