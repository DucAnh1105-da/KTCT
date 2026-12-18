import { useRef, useState } from "react";
import { Card, PageHeader, Badge, Progress } from "../components/ui";
import { useStore } from "../context";
import { chapterStats, dueCount, hasAnswer, overallStats } from "../lib/stats";
import { clearProgress, exportState, parseImport } from "../lib/storage";
import { formatDateTime, formatDuration, percent } from "../lib/format";
import { summarizeAttempt } from "../lib/scoring";

export default function Stats() {
  const { state, setState, questions } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const overall = overallStats(state);
  const chapters = chapterStats(state, questions);
  const due = dueCount(state);
  const recent = state.attempts.slice(0, 20).map((a) => ({ a, score: summarizeAttempt(a) }));

  const exportData = () => {
    const blob = new Blob([exportState(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qsp-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Đã xuất sao lưu.");
  };

  const importData = async (file: File) => {
    const text = await file.text();
    const imported = parseImport(text);
    if (!imported) {
      setMessage("File không hợp lệ. Cần JSON có trường attempts.");
      return;
    }
    setState(() => imported);
    setMessage("Đã nhập dữ liệu thành công.");
  };

  const reset = () => {
    if (confirm("Xoá toàn bộ lịch sử và tiến độ? Thao tác này không thể hoàn tác.")) {
      setState((prev) => clearProgress(prev));
      setMessage("Đã xoá tiến độ.");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Thống kê"
        title="Thống kê tiến độ"
        subtitle="Số liệu tổng hợp từ lịch sử làm bài. Bạn có thể xuất/nhập sao lưu hoặc đặt lại tiến độ."
      />

      <div className="stat-grid">
        <Card className="stat-card">
          <div className="stat-label">Tỷ lệ đúng (kết quả gần nhất)</div>
          <div className="stat-value">{percent(overall.accuracy)}</div>
          <div className="stat-hint">{overall.correct} đúng / {overall.answeredItems} câu có kết quả gần nhất</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-label">Số lượt làm</div>
          <div className="stat-value">{overall.attempts}</div>
          <div className="stat-hint">{formatDuration(overall.timeSec)} tổng thời gian</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-label">Câu cần ôn</div>
          <div className="stat-value">{due}</div>
          <div className="stat-hint">Theo lịch SM-2 rút gọn</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-label">Câu trong ngân hàng</div>
          <div className="stat-value">{questions.length.toLocaleString("vi-VN")}</div>
          <div className="stat-hint">{questions.filter(hasAnswer).length} câu có đáp án/giải quyết</div>
        </Card>
      </div>

      <div className="grid-2">
        <Card>
          <div className="card-head"><h2>Tiến độ theo chương</h2><Badge>{chapters.length} chương</Badge></div>
          <div className="chapter-list">
            {chapters.map((c) => (
              <div key={c.chapter} className="chapter-row">
                <div className="chapter-top"><span>Chương {c.chapter}</span><span>{c.answered}/{c.total}</span></div>
                <Progress value={c.answered} max={c.total} />
                <div className="chapter-sub">Đúng gần nhất: {c.correct} · Sai gần nhất: {c.wrong} · Tỷ lệ: {percent(c.accuracy)}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="card-head"><h2>Dữ liệu người dùng</h2></div>
          <div className="data-actions">
            <button className="primary-btn" onClick={exportData}>Xuất sao lưu (JSON)</button>
            <button className="ghost-btn" onClick={() => fileRef.current?.click()}>Nhập dữ liệu</button>
            <input ref={fileRef} type="file" accept="application/json" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importData(f); e.target.value = ""; }} />
            <button className="danger-btn" onClick={reset}>Đặt lại tiến độ</button>
          </div>
          {message && <div className="notice">{message}</div>}
          <div className="muted-note">
            Sao lưu gồm lịch sử làm bài, trạng thái ôn tập (SM-2) và câu đã nắm vững. Nhập file sẽ thay thế dữ liệu hiện tại.
          </div>
        </Card>
      </div>

      <Card>
        <div className="card-head"><h2>Lượt làm gần đây</h2></div>
        {state.attempts.length === 0 ? (
          <div className="empty compact"><div className="empty-icon">◷</div><h3>Chưa có dữ liệu</h3><p>Hãy làm một bài luyện tập hoặc thi thử.</p></div>
        ) : (
          <div className="attempt-list">
            {recent.map(({ a, score }) => (
              <div key={a.id} className="attempt-row">
                <div>
                  <div className="attempt-title">{a.mode === "exam" ? "Thi thử" : "Luyện tập"} · {a.items.length} câu</div>
                  <div className="attempt-meta">{formatDateTime(a.finishedAt)} · {formatDuration(a.meta.timeSec)}</div>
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
