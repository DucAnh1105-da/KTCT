import { useMemo, useState } from "react";
import { Card, PageHeader, Badge, EmptyState } from "../components/ui";
import { useStore } from "../context";
import type { Question } from "../types";

const chapters = ["1", "2", "3", "4", "5", "6", "Chưa phân loại"];
const types = [
  { value: "single", label: "Trắc nghiệm một đáp án" },
  { value: "essay", label: "Tự luận" },
];
const difficulties = ["nhận biết", "thông hiểu", "vận dụng", "vận dụng cao"];
const statuses = [
  { value: "co_dap_an", label: "Có đáp án" },
  { value: "chua_co_dap_an", label: "Chưa có đáp án" },
  { value: "suy_luyen", label: "Đáp án suy luận" },
];

function readDeepLink(): string {
  const h = window.location.hash;
  const m = h.match(/[?&]q=([^&]+)/);
  return m ? decodeURIComponent(m[1]) : "";
}

export default function Bank() {
  const { questions } = useStore();
  const [query, setQuery] = useState(readDeepLink);
  const [chapter, setChapter] = useState("all");
  const [type, setType] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [status, setStatus] = useState("all");
  const [onlyAnswered, setOnlyAnswered] = useState(false);
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);
  const pageSize = 20;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return questions.filter((x) => {
      if (chapter !== "all" && x.chapter !== chapter) return false;
      if (type !== "all" && x.type !== type) return false;
      if (difficulty !== "all" && x.difficulty !== difficulty) return false;
      if (status !== "all" && x.answerStatus !== status) return false;
      if (onlyAnswered && x.answer === null) return false;
      if (!q) return true;
      return (
        x.id.toLowerCase().includes(q) ||
        x.question.toLowerCase().includes(q) ||
        x.code?.toLowerCase().includes(q) ||
        x.source.name.toLowerCase().includes(q)
      );
    });
  }, [questions, query, chapter, type, difficulty, status, onlyAnswered]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const resetPage = () => setPage(1);

  return (
    <div>
      <PageHeader
        eyebrow="Ngân hàng"
        title="Ngân hàng câu hỏi"
        subtitle={`${filtered.length.toLocaleString("vi-VN")} câu khớp bộ lọc / ${questions.length.toLocaleString("vi-VN")} câu trong ngân hàng. Tìm kiếm theo ID, nội dung, mã câu hoặc tên nguồn.`}
      />

      <Card className="filter-card">
        <div className="filter-grid">
          <label className="field span-2">
            <span>Tìm kiếm</span>
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); resetPage(); }}
              placeholder="VD: giá trị thặng dư, QT-CH3-001, Chương 3..."
            />
          </label>
          <label className="field">
            <span>Chương</span>
            <select value={chapter} onChange={(e) => { setChapter(e.target.value); resetPage(); }}>
              <option value="all">Tất cả</option>
              {chapters.map((c) => <option key={c} value={c}>{c === "Chưa phân loại" ? c : `Chương ${c}`}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Dạng câu hỏi</span>
            <select value={type} onChange={(e) => { setType(e.target.value); resetPage(); }}>
              <option value="all">Tất cả</option>
              {types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Mức độ</span>
            <select value={difficulty} onChange={(e) => { setDifficulty(e.target.value); resetPage(); }}>
              <option value="all">Tất cả</option>
              {difficulties.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Trạng thái đáp án</span>
            <select value={status} onChange={(e) => { setStatus(e.target.value); resetPage(); }}>
              <option value="all">Tất cả</option>
              {statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
        </div>
        <div className="filter-actions">
          <label className="check">
            <input type="checkbox" checked={onlyAnswered} onChange={(e) => { setOnlyAnswered(e.target.checked); resetPage(); }} />
            Chỉ câu có đáp án
          </label>
          <button className="ghost-btn" onClick={() => { setQuery(""); setChapter("all"); setType("all"); setDifficulty("all"); setStatus("all"); setOnlyAnswered(false); setPage(1); }}>
            Đặt lại bộ lọc
          </button>
          <span className="filter-count">{filtered.length} câu</span>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card><EmptyState title="Không có câu hỏi nào khớp" hint="Thử xoá bộ lọc hoặc từ khóa tìm kiếm." /></Card>
      ) : (
        <>
          <div className="list-meta">
            Trang {currentPage}/{pages} · {pageItems.length} câu trên trang
          </div>
          <div className="bank-list">
            {pageItems.map((q) => (
              <QuestionRow key={q.id} q={q} expanded={expanded === q.id} onToggle={() => setExpanded(expanded === q.id ? null : q.id)} />
            ))}
          </div>
          <div className="pager">
            <button className="ghost-btn" disabled={currentPage === 1} onClick={() => setPage(Math.max(1, currentPage - 1))}>Trước</button>
            <span>Trang {currentPage} / {pages}</span>
            <button className="ghost-btn" disabled={currentPage === pages} onClick={() => setPage(Math.min(pages, currentPage + 1))}>Sau</button>
          </div>
        </>
      )}
    </div>
  );
}

function QuestionRow({ q, expanded, onToggle }: { q: Question; expanded: boolean; onToggle: () => void }) {
  return (
    <article className={`bank-item ${expanded ? "open" : ""}`}>
      <button className="bank-head" onClick={onToggle}>
        <div className="bank-id">{q.id}</div>
        <div className="bank-main">
          <div className="bank-tags">
            <Badge tone="info">{q.chapterLabel}</Badge>
            <Badge>{q.type === "essay" ? "Tự luận" : "Trắc nghiệm"}</Badge>
            <Badge>{q.difficulty}</Badge>
            {q.answer === null ? <Badge tone="warn">Chưa có đáp án</Badge> : q.answerStatus === "suy_luyen" ? <Badge tone="warn">Đáp án suy luận</Badge> : <Badge tone="good">Có đáp án gốc</Badge>}
          </div>
          <div className="bank-question">{q.question}</div>
          <div className="bank-source">{q.source.name}{q.source.page ? ` · tr. ${q.source.page}` : ""}</div>
        </div>
        <span className="chev">{expanded ? "▾" : "▸"}</span>
      </button>
      {expanded && (
        <div className="bank-body">
          {q.type === "essay" ? (
            <div className="solution-box">
              <h4>Lời giải / đáp án tham khảo</h4>
              <p>{q.solution}</p>
            </div>
          ) : (
            <>
              <div className="option-list">
                {q.options.map((o, i) => {
                  const isAnswer = q.answer === i;
                  return (
                    <div key={i} className={`option-row ${isAnswer ? "correct" : ""}`}>
                      <span className="option-letter">${String.fromCharCode(65 + i)}</span>
                      <span>{o}</span>
                      {isAnswer && <Badge tone={q.answerStatus === "suy_luyen" ? "warn" : "good"}>{q.answerStatus === "suy_luyen" ? "Đáp án suy luận" : "Đáp án gốc"}</Badge>}
                    </div>
                  );
                })}
              </div>
              {q.explanation && (
                <div className="explanation-box">
                  <h4>Giải thích</h4>
                  <p>{q.explanation}</p>
                </div>
              )}
              {!q.explanation && q.answer !== null && (
                <div className="muted-note">Nguồn chưa cung cấp giải thích cho câu này.</div>
              )}
              {q.answerStatus === "suy_luyen" && (
                <div className="warning-box">Đáp án được tự giải từ kiến thức môn học, chưa có đáp án gốc xác nhận. Hãy đối chiếu giáo trình trước khi dùng làm đáp án ôn thi.</div>
              )}
              {q.answer === null && (
                <div className="warning-box">
                  Chưa có đáp án trong nguồn. Câu này được đánh dấu cần kiểm tra; không tự suy đoán khi ôn thi.
                </div>
              )}
            </>
          )}
          <div className="bank-foot">
            <span>Nguồn: {q.source.name}</span>
            {q.source.url ? <a href={q.source.url} target="_blank" rel="noreferrer">Mở nguồn</a> : <span>Tr. {q.source.page ?? "—"}</span>}
            {q.requiresReview && <Badge tone="warn">Cần kiểm tra</Badge>}
          </div>
        </div>
      )}
    </article>
  );
}
