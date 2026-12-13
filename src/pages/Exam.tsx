import { useEffect, useMemo, useRef, useState } from "react";
import { Card, PageHeader, Badge } from "../components/ui";
import { useStore } from "../context";
import { buildSession, type BuildOptions } from "../lib/session";
import { attemptFromItems, summarizeAttempt } from "../lib/scoring";
import { recordAttempt } from "../lib/storage";
import { formatDuration } from "../lib/format";
import type { Attempt, SessionItem } from "../types";

export default function Exam() {
  const { state, setState, questions } = useStore();
  const [count, setCount] = useState(20);
  const [minutes, setMinutes] = useState(20);
  const [phase, setPhase] = useState<"setup" | "quiz" | "result">("setup");
  const [session, setSession] = useState<SessionItem[]>([]);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(minutes * 60);
  const startedAt = useRef(Date.now());
  const submitted = useRef(false);
  const timerRef = useRef<number | null>(null);

  const answeredPool = questions.filter((q) => q.answer !== null);

  const start = () => {
    const opts: BuildOptions = {
      chapters: [], types: [], difficulties: [], answeredOnly: true,
      count: Math.min(count, answeredPool.length),
      shuffleQuestions: true, shuffleOptions: true,
    };
    const items = buildSession(questions, opts);
    if (items.length === 0) return;
    setSession(items);
    setIndex(0);
    setAttempt(null);
    submitted.current = false;
    startedAt.current = Date.now();
    setSecondsLeft(Math.max(1, minutes * 60));
    setPhase("quiz");
  };

  useEffect(() => {
    if (phase !== "quiz") return;
    timerRef.current = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(timerRef.current ?? undefined);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerRef.current ?? undefined);
  }, [phase]);

  useEffect(() => {
    if (phase === "quiz" && secondsLeft === 0 && !submitted.current) {
      submitted.current = true;
      submit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, phase]);

  const updateSelected = (i: number, selectedIndex: number) => {
    setSession((prev) => prev.map((it, idx) => (idx === i ? { ...it, selectedIndex } : it)));
  };

  const submit = () => {
    if (submitted.current || session.length === 0) return;
    submitted.current = true;
    const finishedAt = Date.now();
    const a = attemptFromItems("exam", session, startedAt.current, finishedAt, {
      chapters: [], types: [], count: session.length,
      timeSec: Math.round((finishedAt - startedAt.current) / 1000),
      shuffleOptions: true,
    });
    setState((prev) => recordAttempt(prev, a));
    setAttempt(a);
    setPhase("result");
  };

  const qmap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const current = session[index];
  const score = attempt ? summarizeAttempt(attempt) : null;
  const minutesLeft = Math.floor(secondsLeft / 60);
  const secondsLeftOver = secondsLeft % 60;

  if (phase === "result" && attempt) {
    return (
      <div>
        <PageHeader eyebrow="Kết quả thi" title="Bài thi thử hoàn thành" subtitle={`${formatDuration(attempt.meta.timeSec)} đã làm bài · ${attempt.items.length} câu`} />
        <div className="result-grid">
          <Card className="result-main">
            <div className="result-score">
              <span>{score?.percent !== null && score?.percent !== undefined ? `${Math.round(score.percent)}%` : "—"}</span>
              <small>{score?.correct ?? 0}/{score?.answered ?? 0} câu đúng (trong {score?.total ?? 0} câu)</small>
            </div>
            <div className="result-stats">
              <div><b>{score?.total ?? 0}</b><span>tổng câu</span></div>
              <div><b>{score?.answered ?? 0}</b><span>đã trả lời</span></div>
              <div><b>{score?.correct ?? 0}</b><span>đúng</span></div>
              <div><b>{Math.max(0, (score?.total ?? 0) - (score?.answered ?? 0))}</b><span>chưa trả lời</span></div>
            </div>
            <div className="result-actions">
              <button className="primary-btn" onClick={() => { setPhase("setup"); setAttempt(null); }}>Làm thi lại</button>
              <a className="ghost-btn" href="#/wrong">Xem câu sai</a>
            </div>
          </Card>
          <Card>
            <div className="card-head"><h2>Những câu sai / chưa trả lời</h2></div>
            <div className="review-list">
              {attempt.items.filter((i) => i.correct !== true).slice(0, 30).map((it) => {
                const q = qmap.get(it.questionId);
                if (!q) return null;
                return (
                  <div key={it.questionId} className="review-item">
                    <div className="review-head">
                      <Badge tone={it.correct === false ? "bad" : "warn"}>{it.correct === false ? "Sai" : "Chưa trả lời"}</Badge>
                      <span>{q.id}</span>
                    </div>
                    <div className="review-q">{q.question}</div>
                    <div className="review-ans">Bạn chọn: {it.selectedIndex !== null && q.options[it.selectedIndex] ? q.options[it.selectedIndex] : "chưa trả lời"}</div>
                    {q.answer !== null && <div className="review-ans correct">{q.answerStatus === "suy_luyen" ? "Đáp án suy luận:" : "Đáp án:"} {q.options[q.answer]}</div>}
                    {q.explanation && <p>{q.explanation}</p>}
                  </div>
                );
              })}
              {attempt.items.filter((i) => i.correct !== true).length === 0 && <p className="muted-note">Hoàn toàn đúng!</p>}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (phase === "quiz" && current) {
    return (
      <div>
        <PageHeader eyebrow="Thi thử" title={`Câu ${index + 1}/${session.length}`} subtitle="Có hạn thời gian. Bạn có thể đánh dấu câu cần xem lại; nộp bài để chấm tự động." />
        <div className="exam-top">
          <div className={`timer ${secondsLeft <= 60 ? "urgent" : ""}`}>
            <span>{String(minutesLeft).padStart(2, "0")}:{String(secondsLeftOver).padStart(2, "0")}</span>
            <small>còn lại</small>
          </div>
          <div className="quiz-top-right">
            <Badge>{current.question.chapterLabel}</Badge>
            <Badge>{current.question.difficulty}</Badge>
            <button className={`ghost-btn small ${current.flagged ? "flagged" : ""}`} onClick={() => setSession((p) => p.map((it, i) => i === index ? { ...it, flagged: !it.flagged } : it))}>
              {current.flagged ? "Đã đánh dấu" : "Đánh dấu"}
            </button>
          </div>
        </div>

        <Card className="quiz-card">
          <div className="quiz-tags">
            <Badge tone="info">{current.question.type === "essay" ? "Tự luận" : "Trắc nghiệm"}</Badge>
            <Badge>{current.question.topic}</Badge>\n            {current.question.answerStatus === "suy_luyen" && <Badge tone="warn">Đáp án suy luận</Badge>}
          </div>
          <h2 className="quiz-question">{current.question.question}</h2>
          <div className="quiz-options">
            {current.options.map((opt, i) => {
              const isSelected = current.selectedIndex === i;
              return (
                <button
                  key={i}
                  className={`quiz-option ${isSelected ? "selected" : ""}`}
                  onClick={() => updateSelected(index, i)}
                >
                  <span className="option-letter">{String.fromCharCode(65 + i)}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <div className="quiz-footer">
          <button className="ghost-btn" disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>← Trước</button>
          <span className="quiz-position">Câu {index + 1}/{session.length}</span>
          {index < session.length - 1 ? (
            <button className="primary-btn" onClick={() => setIndex((i) => i + 1)}>Sau →</button>
          ) : (
            <button className="primary-btn" onClick={submit}>Nộp bài</button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Thi thử"
        title="Tạo đề thi thử"
        subtitle="Chỉ lấy câu có đáp án để chấm tự động; một phần là đáp án suy luận, chưa có đáp án gốc xác nhận. Mặc định 20 câu, 20 phút."
      />
      <Card>
        <div className="setup-grid">
          <div className="setup-section">
            <h3>Số câu</h3>
            <select className="input-select" value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[10, 20, 30, 40, 50].map((n) => <option key={n} value={n}>{n} câu</option>)}
            </select>
          </div>
          <div className="setup-section">
            <h3>Thời gian</h3>
            <select className="input-select" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              <option value={10}>10 phút</option>
              <option value={20}>20 phút</option>
              <option value={30}>30 phút</option>
              <option value={45}>45 phút</option>
              <option value={60}>60 phút</option>
            </select>
          </div>
        </div>
        <div className="setup-start">
          <span className="muted-note">{answeredPool.length} câu có đáp án trong ngân hàng · gồm {answeredPool.filter((q) => q.answerStatus === "suy_luyen").length} đáp án suy luận</span>
          <button className="primary-btn big" disabled={answeredPool.length === 0} onClick={start}>Bắt đầu thi</button>
        </div>
      </Card>
    </div>
  );
}
