import { useMemo, useRef, useState } from "react";
import { Card, PageHeader, Badge, EmptyState } from "../components/ui";
import { useStore } from "../context";
import { buildSession, type BuildOptions } from "../lib/session";
import { dueCards } from "../lib/spaced";
import { attemptFromItems, summarizeAttempt } from "../lib/scoring";
import { hasAnswer, questionPerformance } from "../lib/stats";
import { recordAttempt } from "../lib/storage";
import { formatDateTime, formatDuration } from "../lib/format";
import type { Attempt, Question, SessionItem } from "../types";

const ALL = "all";

export default function Practice() {
  const { state, setState, questions } = useStore();
  const wrongReviewMode = typeof window !== "undefined" && new URLSearchParams(window.location.hash.split("?")[1] ?? "").get("source") === "wrong";
  const performance = useMemo(() => questionPerformance(state), [state]);
  const [chapters, setChapters] = useState<string[]>([]);
  const [difficulties, setDifficulties] = useState<string[]>([]);
  const [count, setCount] = useState(20);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [immediate, setImmediate] = useState(true);

  const [phase, setPhase] = useState<"setup" | "quiz" | "result">("setup");
  const [session, setSession] = useState<SessionItem[]>([]);
  const [index, setIndex] = useState(0);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const startedAt = useRef(Date.now());
  const [config, setConfig] = useState<BuildOptions | null>(null);

  const pool = useMemo(() => {
    const filtered = questions.filter((q) => {
      if (chapters.length > 0 && !chapters.includes(q.chapter)) return false;
      if (difficulties.length > 0 && !difficulties.includes(q.difficulty)) return false;
      if (wrongReviewMode) {
        const stats = performance.get(q.id);
        if (!stats || stats.wrongCount < 2 || stats.mastered || !hasAnswer(q)) return false;
      }
      return true;
    });
    if (wrongReviewMode) filtered.sort((a, b) => {
      const pa = performance.get(a.id)!;
      const pb = performance.get(b.id)!;
      return pb.wrongCount - pa.wrongCount || pa.correctCount - pb.correctCount;
    });
    return filtered;
  }, [questions, chapters, difficulties, wrongReviewMode, performance]);

  const toggle = (arr: string[], set: (v: string[]) => void, value: string) => {
    set(arr.includes(value) ? arr.filter((x) => x !== value) : [...arr, value]);
  };

  const start = () => {
    if (pool.length === 0) return;
    const opts: BuildOptions = {
      chapters, types: [], difficulties,
      answeredOnly: false,
      count: count > 0 ? Math.min(count, pool.length) : 0,
      shuffleQuestions: wrongReviewMode ? false : shuffleQuestions, shuffleOptions,
    };
    const items = buildSession(pool, opts);
    if (items.length === 0) return;
    setConfig(opts);
    setSession(items);
    setIndex(0);
    setAttempt(null);
    startedAt.current = Date.now();
    setPhase("quiz");
  };

  const startReview = () => {
    if (dueQuestions.length === 0) return;
    const opts: BuildOptions = {
      chapters: [], types: [], difficulties: [],
      answeredOnly: false,
      count: Math.min(20, dueQuestions.length),
      shuffleQuestions: true,
      shuffleOptions,
    };
    const items = buildSession(dueQuestions, opts);
    if (items.length === 0) return;
    setConfig(opts);
    setSession(items);
    setIndex(0);
    setAttempt(null);
    startedAt.current = Date.now();
    setPhase("quiz");
  };

  const updateSelected = (i: number, selectedIndex: number) => {
    setSession((prev) => prev.map((it, idx) => (idx === i ? { ...it, selectedIndex } : it)));
  };

  const submit = () => {
    if (session.length === 0) return;
    const finishedAt = Date.now();
    const a = attemptFromItems("practice", session, startedAt.current, finishedAt, {
      chapters: config?.chapters ?? [],
      types: config?.types ?? [],
      count: session.length,
      timeSec: Math.round((finishedAt - startedAt.current) / 1000),
      shuffleOptions: !!config?.shuffleOptions,
    });
    setState((prev) => recordAttempt(prev, a));
    setAttempt(a);
    setPhase("result");
  };

const qmap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const dueQuestions = useMemo(
    () => dueCards(state.cards)
      .map((id) => qmap.get(id))
      .filter((q): q is Question => Boolean(q) && q!.type === "single" && hasAnswer(q!)),
    [state.cards, qmap],
  );
  const current = session[index];
  const score = attempt ? summarizeAttempt(attempt) : null;

  if (phase === "result" && attempt) {
    return (
      <div>
        <PageHeader eyebrow={wrongReviewMode ? "Kết quả ôn tập" : "Kết quả"} title={wrongReviewMode ? "Hoàn thành bài ôn tập câu sai" : "Bài luyện tập hoàn thành"} subtitle={`${formatDateTime(attempt.finishedAt)} · ${formatDuration(attempt.meta.timeSec)}`} />
        <div className="result-grid">
          <Card className="result-main">
            <div className="result-score">
              <span>{score?.percent ?? "—"}</span>
              <small>{score?.correct ?? 0}/{score?.answered ?? 0} câu đã trả lời đúng</small>
            </div>
            <div className="result-stats">
              <div><b>{score?.total ?? 0}</b><span>tổng câu</span></div>
              <div><b>{score?.answered ?? 0}</b><span>đã trả lời</span></div>
              <div><b>{score?.correct ?? 0}</b><span>đúng</span></div>
              <div><b>{Math.max(0, (score?.total ?? 0) - (score?.answered ?? 0))}</b><span>chưa trả lời</span></div>
            </div>
            <div className="result-actions">
              <button className="primary-btn" onClick={() => { setPhase("setup"); setAttempt(null); }}>Làm lại</button>
              <a className="ghost-btn" href="#/wrong">Xem câu sai</a>
              <a className="ghost-btn" href="#/bank">Xem ngân hàng</a>
            </div>
          </Card>
          <Card>
            <div className="card-head"><h2>Những câu cần xem lại</h2></div>
            <div className="review-list">
              {attempt.items.filter((i) => i.correct === false).slice(0, 20).map((it) => {
                const q = qmap.get(it.questionId);
                if (!q) return null;
                return (
                  <div key={it.questionId} className="review-item">
                    <div className="review-head"><Badge tone="bad">Sai</Badge><span>{q.id}</span></div>
                    <div className="review-q">{q.question}</div>
                    <div className="review-ans">Bạn chọn: {it.selectedIndex !== null && q.options[it.selectedIndex] ? q.options[it.selectedIndex] : "chưa trả lời"}</div>
                    {q.answer !== null && <div className="review-ans correct">{q.answerStatus === "suy_luyen" ? "Đáp án suy luận:" : "Đáp án:"} {q.options[q.answer]}</div>}
                    {q.explanation && <p>{q.explanation}</p>}
                  </div>
                );
              })}
              {attempt.items.filter((i) => i.correct === false).length === 0 && <p className="muted-note">Chưa có câu nào sai. Chúc mừng!</p>}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (phase === "quiz" && current) {
    const answered = current.selectedIndex !== null;
    const correct = current.selectedIndex === null ? null : current.selectedIndex === current.correctIndex;
    return (
      <div>
        <PageHeader eyebrow="Luyện tập" title={`Câu ${index + 1}/${session.length}`} subtitle="Chọn đáp án và xem giải thích. Đáp án suy luận được đánh dấu riêng vì chưa có đáp án gốc xác nhận." />
        <div className="quiz-top">
          <div className="quiz-progress">
            <div className="progress"><div className="progress-bar" style={{ width: `${((index + (answered ? 1 : 0)) / session.length) * 100}%` }} /></div>
            <span>{index + 1}/{session.length}</span>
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
            <Badge tone="info">Trắc nghiệm</Badge>
            <Badge>{current.question.topic}</Badge>
            {current.question.answer === null ? <Badge tone="warn">Chưa có đáp án</Badge> : current.question.answerStatus === "suy_luyen" ? <Badge tone="warn">Đáp án suy luận</Badge> : null}
          </div>
          <h2 className="quiz-question">{current.question.question}</h2>

          <div className="quiz-options">
            {current.options.map((opt, i) => {
              const isCorrect = i === current.correctIndex;
              const isSelected = current.selectedIndex === i;
              const show = answered && (immediate || isSelected || isCorrect);
              return (
                <button
                  key={i}
                  className={`quiz-option ${show ? (isCorrect ? "correct" : isSelected ? "wrong" : "") : ""}`}
                  onClick={() => { if (!answered || !immediate) updateSelected(index, i); }}
                  disabled={answered && immediate}
                >
                  <span className="option-letter">{String.fromCharCode(65 + i)}</span>
                  <span>{opt}</span>
                  {show && isCorrect && <span className="option-mark">✓</span>}
                  {show && isSelected && !isCorrect && <span className="option-mark">✕</span>}
                </button>
              );
            })}
          </div>

          {answered && (
            <div className={`feedback ${correct ? "good" : "bad"}`}>
              <strong>{correct ? (current.question.answerStatus === "suy_luyen" ? "Đúng theo đáp án suy luận" : "Chính xác") : (current.question.answerStatus === "suy_luyen" ? "Chưa đúng theo đáp án suy luận" : "Chưa đúng")}</strong>
              {current.question.answer === null && <span> Câu này chưa có đáp án nên chưa được chấm tự động.</span>}{current.question.answerStatus === "suy_luyen" && <span> Đáp án được tự giải, chưa có đáp án gốc xác nhận.</span>}
              {(current.question.explanation || current.question.solution) && (
                <p>{current.question.explanation || current.question.solution}</p>
              )}
            </div>
          )}
          {!answered && (
            <div className="muted-note">Chọn một phương án để xem phản hồi. Câu chưa có đáp án vẫn có thể được chọn để đọc giải thích.</div>
          )}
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
        eyebrow={wrongReviewMode ? "Ôn tập có trọng tâm" : "Luyện tập"}
        title={wrongReviewMode ? "Ôn tập câu sai nhiều lần" : "Tạo bài luyện tập"}
        subtitle={wrongReviewMode ? `${pool.length} câu sai ít nhất 2 lần, chưa đạt tiêu chí nắm vững. Câu được ưu tiên theo số lần sai nhiều nhất.` : `${pool.length.toLocaleString("vi-VN")} câu phù hợp với bộ lọc. Chọn chương, mức độ và số lượng; hệ thống sẽ trộn thứ tự và (tuỳ chọn) phương án.`}
      />
      <Card>
        <div className="setup-grid">
          <div className="setup-section">
            <h3>Chương</h3>
            <div className="chip-row">
              {["1", "2", "3", "4", "5", "6", "Chưa phân loại"].map((c) => (
                <button key={c} className={`chip ${chapters.includes(c) ? "on" : ""}`} onClick={() => toggle(chapters, setChapters, c)}>
                  {c === "Chưa phân loại" ? "Chưa phân loại" : `Chương ${c}`}
                </button>
              ))}
            </div>
          </div>
          <div className="setup-section">
            <h3>Mức độ</h3>
            <div className="chip-row">
              {["nhận biết", "thông hiểu", "vận dụng"].map((d) => (
                <button key={d} className={`chip ${difficulties.includes(d) ? "on" : ""}`} onClick={() => toggle(difficulties, setDifficulties, d)}>{d}</button>
              ))}
            </div>
          </div>
          <div className="setup-section">
            <h3>Số câu</h3>
            <select className="input-select" value={count} onChange={(e) => setCount(Number(e.target.value))}>
              <option value={10}>10 câu</option>
              <option value={20}>20 câu</option>
              <option value={30}>30 câu</option>
              <option value={50}>50 câu</option>
              <option value={0}>Tất cả</option>
            </select>
          </div>
        </div>

        {wrongReviewMode && <div className="muted-box">Chế độ này chỉ lấy câu đã sai từ 2 lần trở lên, chưa đạt tiêu chí nắm vững và có đáp án để chấm tự động. Câu được xếp theo số lần sai giảm dần.</div>}

        <div className="setup-options">
          {!wrongReviewMode ? <label className="check"><input type="checkbox" checked={shuffleQuestions} onChange={(e) => setShuffleQuestions(e.target.checked)} /> Trộn thứ tự câu hỏi</label> : <span className="muted-note">Thứ tự ưu tiên theo số lần sai</span>}
          <label className="check"><input type="checkbox" checked={shuffleOptions} onChange={(e) => setShuffleOptions(e.target.checked)} /> Trộn phương án trả lời</label>
          <label className="check"><input type="checkbox" checked={immediate} onChange={(e) => setImmediate(e.target.checked)} /> Xem giải thích ngay sau khi trả lời</label>
        </div>

        {!wrongReviewMode && dueQuestions.length > 0 && (
          <div className="setup-review">
            <div>
              <b>Ôn tập theo lịch</b>
              <div className="muted-note">{dueQuestions.length} câu đã đến hạn hoặc chưa từng ôn. Bài ôn tập giới hạn 20 câu và sẽ cập nhật lịch sau mỗi câu.</div>
            </div>
            <button className="ghost-btn" onClick={startReview}>Bắt đầu ôn tập</button>
          </div>
        )}

        <div className="setup-start">
          <span className="muted-note">{pool.length} câu khả dụng · {questions.filter(hasAnswer).length} câu có đáp án/giải quyết</span>
          <button className="primary-btn big" disabled={pool.length === 0} onClick={start}>{wrongReviewMode ? "Bắt đầu ôn tập câu sai" : "Bắt đầu luyện tập"}</button>
        </div>
      </Card>
    </div>
  );
}
