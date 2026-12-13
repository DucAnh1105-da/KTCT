import { useMemo, useState } from "react";
import { Card, PageHeader, Badge, EmptyState } from "../components/ui";
import { useStore } from "../context";
import { buildWrongEntries } from "../lib/stats";
import { formatDateTime } from "../lib/format";

export default function Wrong() {
  const { state, setState, questions } = useStore();
  const [filter, setFilter] = useState("all");
  const wrong = useMemo(() => buildWrongEntries(state), [state]);
  const qmap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const items = [...wrong.entries()]
    .filter(([id]) => !state.mastered.includes(id))
    .map(([id, v]) => ({ id, ...v, q: qmap.get(id) }))
    .filter((x) => x.q !== undefined)
    .sort((a, b) => b.wrongCount - a.wrongCount);

  const visible = items.filter((x) => {
    if (filter === "wrong2") return x.wrongCount >= 2;
    if (filter === "recent") return x.lastWrong >= Date.now() - 7 * 24 * 60 * 60 * 1000;
    return true;
  });

  const mastered = (id: string) => setState((prev) => ({ ...prev, mastered: [...new Set([...prev.mastered, id])] }));

  return (
    <div>
      <PageHeader
        eyebrow="Câu hỏi sai"
        title="Ngân hàng câu hỏi sai"
        subtitle={`${items.length} câu từng sai · ${items.reduce((s, x) => s + x.wrongCount, 0)} lần sai. Câu được đánh dấu "đã nắm vững" sẽ được ẩn khỏi danh sách này.`}
      />

      <div className="stat-grid">
        <Card className="stat-card">
          <div className="stat-label">Câu từng sai</div>
          <div className="stat-value">{items.length}</div>
          <div className="stat-hint">{state.mastered.length} câu đã nắm vững</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-label">Tổng lần sai</div>
          <div className="stat-value">{items.reduce((s, x) => s + x.wrongCount, 0)}</div>
          <div className="stat-hint">Ưu tiên câu sai nhiều lần</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-label">Lượt làm bài</div>
          <div className="stat-value">{state.attempts.length}</div>
          <div className="stat-hint">Từ lịch sử trong trình duyệt</div>
        </Card>
      </div>

      <Card>
        <div className="filter-actions">
          <label className="check">
            Lọc:
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">Tất cả</option>
              <option value="wrong2">Sai 2 lần trở lên</option>
              <option value="recent">Sai trong 7 ngày</option>
            </select>
          </label>
          <a className="ghost-btn small" href="#/practice">Luyện tập chung</a>
        </div>
        {visible.length === 0 ? (
          <EmptyState title="Không có câu nào trong danh sách này" hint="Chúc mừng hoặc hãy làm một bài luyện tập." />
        ) : (
          <div className="wrong-table">
            {visible.map((w) => (
              <div key={w.id} className="wrong-table-row">
                <div className="wrong-table-main">
                  <div className="wrong-head">
                    <Badge tone="bad">{w.wrongCount} lần sai</Badge>
                    <span>{w.id}</span>
                    {w.lastCorrect && <Badge tone="good">Đã từng đúng</Badge>}
                  </div>
                  <div className="wrong-q">{w.q?.question}</div>
                  <div className="wrong-meta">
                    Lần sai cuối: {formatDateTime(w.lastWrong)} · {w.q?.chapterLabel}
                  </div>
                </div>
                <div className="wrong-table-actions">
                  <a className="ghost-btn small" href={`#/bank?q=${encodeURIComponent(w.id)}`}>Xem chi tiết</a>
                  <button className="ghost-btn small" onClick={() => mastered(w.id)}>Đã nắm vững</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
