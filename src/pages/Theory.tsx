import { useMemo, useState } from "react";
import { Card, PageHeader, Badge, EmptyState } from "../components/ui";
import { useStore } from "../context";
import type { TheoryNote } from "../types";

function renderBlocks(text: string) {
  return text.split(/\n+/).filter((b) => b.trim().length > 0);
}

export default function Theory() {
  const { theory, questions } = useStore();
  const [query, setQuery] = useState("");
  const [chapter, setChapter] = useState("all");
  const [selectedId, setSelectedId] = useState<string>(theory[0]?.id ?? "");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return theory.filter((t) => {
      if (chapter !== "all" && t.chapter !== chapter) return false;
      if (!q) return true;
      return t.title.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q);
    });
  }, [theory, query, chapter]);

  const selected = theory.find((t) => t.id === selectedId) ?? filtered[0] ?? null;
  const related = selected
    ? questions.filter((q) => q.type === "essay" && q.chapter === selected.chapter)
    : [];

  return (
    <div>
      <PageHeader
        eyebrow="Lý thuyết"
        title="Hệ thống ghi chú theo chương"
        subtitle="Các chuyên đề được tổng hợp từ lời giải trong CK KTCT 3. Mỗi ghi chú đều gắn với nguồn và có thể liên kết tới câu hỏi tương ứng."
      />

      <div className="theory-layout">
        <Card className="theory-list-card">
          <div className="card-head">
            <h2>Danh sách chuyên đề</h2>
            <Badge>{theory.length} mục</Badge>
          </div>
          <label className="field">
            <span>Tìm ghi chú</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Từ khóa lý thuyết..." />
          </label>
          <label className="field">
            <span>Chương</span>
            <select value={chapter} onChange={(e) => setChapter(e.target.value)}>
              <option value="all">Tất cả</option>
              {["1", "2", "3", "4", "5", "6"].map((c) => <option key={c} value={c}>Chương {c}</option>)}
            </select>
          </label>
          <div className="theory-list">
            {filtered.map((t) => (
              <button
                key={t.id}
                className={`theory-item ${selected?.id === t.id ? "active" : ""}`}
                onClick={() => setSelectedId(t.id)}
              >
                <div className="theory-chapter">Chương {t.chapter}</div>
                <div className="theory-title">{t.title}</div>
                <div className="theory-summary">{t.summary.slice(0, 180)}...</div>
              </button>
            ))}
            {filtered.length === 0 && <EmptyState title="Không tìm thấy" hint="Thử từ khóa khác." />}
          </div>
        </Card>

        <Card className="theory-reader">
          {selected ? (
            <>
              <div className="reader-head">
                <div>
                  <div className="eyebrow">Chương {selected.chapter}</div>
                  <h2>{selected.title}</h2>
                </div>
                <Badge tone="info">{selected.source.name}</Badge>
              </div>
              <div className="reader-meta">
                <span>Nguồn: {selected.source.name}</span>
                <span>Nội dung: {selected.content.join(" ").length.toLocaleString("vi-VN")} ký tự</span>
              </div>
              <div className="reader-content">
                {selected.content.flatMap((block, i) =>
                  renderBlocks(block).map((line, j) => {
                    const isBullet = /^([-•▪●❑]|\+\s)/.test(line.trim());
                    const cls = isBullet ? "reader-bullet" : "reader-p";
                    return <div key={`${i}-${j}`} className={cls}>{line.trim()}</div>;
                  }),
                )}
              </div>
              <div className="reader-related">
                <h3>Câu hỏi liên quan</h3>
                {related.length === 0 ? (
                  <p className="muted-note">Chưa gắn câu hỏi tự luận với ghi chú này.</p>
                ) : (
                  <div className="related-list">
                    {related.map((q) => (
                      <a key={q.id} className="related-item" href="#/bank">
                        <strong>{q.id}</strong>
                        <span>{q.question.slice(0, 180)}</span>
                        <Badge>{q.type === "essay" ? "Tự luận" : "Trắc nghiệm"}</Badge>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <EmptyState title="Chưa có ghi chú" hint="Các chuyên đề sẽ xuất hiện ở đây sau khi tải dữ liệu." />
          )}
        </Card>
      </div>
    </div>
  );
}
