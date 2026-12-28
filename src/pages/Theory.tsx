import { useMemo, useState } from "react";
import { Card, PageHeader, Badge, EmptyState } from "../components/ui";
import { useStore } from "../context";
import guide from "../data/theory-guide.json";

type Tab = "map" | "videos" | "calc";
const playlistEmbed = "https://www.youtube-nocookie.com/embed/videoseries?list=PLIxiL2T0TdXF5rxQZXbUDl0W8sG7atn12";
const featuredEmbed = "https://www.youtube-nocookie.com/embed/z8dEtOLY-uY";

function renderBlocks(text: string) {
  return text.split(/\n+/).filter((b) => b.trim().length > 0);
}

export default function Theory() {
  const { theory } = useStore();
  const [query, setQuery] = useState("");
  const [chapter, setChapter] = useState("1");
  const [selectedId, setSelectedId] = useState<string>(theory[0]?.id ?? "");
  const [tab, setTab] = useState<Tab>("map");
  const activeGuide = guide.chapters.find((item) => item.id === chapter) ?? guide.chapters[0];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return theory.filter((t) => {
      if (chapter !== "all" && t.chapter !== chapter) return false;
      if (!q) return true;
      return t.title.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q);
    });
  }, [theory, query, chapter]);
  const selected = filtered.find((t) => t.id === selectedId) ?? filtered[0] ?? null;
  const visibleGuides = chapter === "all" ? guide.chapters : activeGuide ? [activeGuide] : [];
  const exercises = guide.exercises.filter((item) => chapter === "all" || item.chapter === chapter);

  return (
    <div>
      <PageHeader
        eyebrow="Lý thuyết & hệ thống ôn tập"
        title="Bản đồ kiến thức theo chương"
        subtitle="Sơ đồ cây, trọng tâm thường gặp, video bài giảng và bài tập tính toán được gom theo từng chương. Phần ghi chú gốc vẫn được giữ bên dưới."
      />

      <Card className="theory-guide-card">
        <div className="theory-guide-toolbar">
          <label className="field theory-chapter-select">
            <span>Chọn chương học</span>
            <select value={chapter} onChange={(e) => setChapter(e.target.value)}>
              {guide.chapters.map((item) => <option key={item.id} value={item.id}>{item.title} · {item.subtitle}</option>)}
              <option value="all">Tất cả chương</option>
            </select>
          </label>
          <div className="theory-tabs" role="tablist" aria-label="Nội dung lý thuyết">
            <button className={tab === "map" ? "active" : ""} onClick={() => setTab("map")}>Sơ đồ & trọng tâm</button>
            <button className={tab === "videos" ? "active" : ""} onClick={() => setTab("videos")}>Video bài giảng</button>
            <button className={tab === "calc" ? "active" : ""} onClick={() => setTab("calc")}>Bài tập tính toán</button>
          </div>
        </div>

        {tab === "map" && visibleGuides.length > 0 && (
          <div className="theory-guide-content">
            {chapter === "all" && <div className="theory-guide-heading"><div><div className="eyebrow">Tổng quan</div><h2>Sơ đồ kiến thức toàn môn</h2></div><Badge tone="info">6 chương</Badge></div>}
            {visibleGuides.map((chapterGuide) => (
              <section className="chapter-map-section" key={chapterGuide.id}>
                <div className="theory-guide-heading">
                  <div><div className="eyebrow">{chapterGuide.title}</div><h2>{chapterGuide.subtitle}</h2></div>
                  <Badge tone="info">{chapterGuide.tree.length} nhánh kiến thức</Badge>
                </div>
                <div className="knowledge-tree">
                  {chapterGuide.tree.map((branch, index) => (
                    <section className="knowledge-branch" key={branch.label}>
                      <div className="knowledge-root"><span>{index + 1}</span>{branch.label}</div>
                      <div className="knowledge-leaves">
                        {branch.children.map((leaf) => <div className="knowledge-leaf" key={leaf}>{leaf}</div>)}
                      </div>
                    </section>
                  ))}
                </div>
                <div className="exam-focus">
                  <h3><span>✦</span> Nội dung trọng tâm thường xuất hiện trong câu hỏi</h3>
                  <ul>{chapterGuide.focus.map((item) => <li key={item}>{item}</li>)}</ul>
                  <p className="muted-note">Đây là định hướng ôn tập theo cấu trúc kiến thức và ngân hàng câu hỏi hiện có, không phải cam kết về đề thi.</p>
                </div>
              </section>
            ))}
          </div>
        )}

        {tab === "videos" && (
          <div className="theory-video-content">
            <div className="theory-guide-heading">
              <div><div className="eyebrow">{chapter === "all" ? "Học liệu video" : activeGuide.title}</div><h2>Video bài giảng</h2></div>
              <Badge tone="good">Nguồn do bạn cung cấp</Badge>
            </div>
            <p className="muted-note">Danh sách phát được nhúng để bạn chọn bài tương ứng với chương đang học. Hiện chưa có metadata tiêu đề từng video để gắn chính xác từng video riêng lẻ cho từng chương.</p>
            <div className="video-frame-wrap"><iframe src={playlistEmbed} title="Playlist bài giảng Kinh tế chính trị" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div>
            <div className="video-resource-links">
              <a href={guide.playlistUrl} target="_blank" rel="noreferrer">Mở toàn bộ playlist trên YouTube ↗</a>
              <a href={guide.featuredVideoUrl} target="_blank" rel="noreferrer">Mở video bổ sung bạn gửi ↗</a>
            </div>
            <div className="featured-video">
              <h3>Video bổ sung</h3>
              <div className="video-frame-wrap"><iframe src={featuredEmbed} title="Video bài giảng bổ sung" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div>
            </div>
          </div>
        )}

        {tab === "calc" && (
          <div className="theory-calc-content">
            <div className="theory-guide-heading">
              <div><div className="eyebrow">Luyện tập vận dụng</div><h2>{chapter === "all" ? "Công thức & bài tập tính toán" : activeGuide.title + " · Bài tập"}</h2></div>
              <Badge>{exercises.length} bài mẫu</Badge>
            </div>
            <div className="formula-grid">
              {guide.formulas.filter((item) => chapter === "all" || item.chapter === chapter).map((item) => <article className="formula-card" key={item.name}><h3>{item.name}</h3><div className="formula-expression">{item.formula}</div><p>{item.note}</p></article>)}
            </div>
            <div className="calculation-list">
              {exercises.length ? exercises.map((item, index) => (
                <details className="calculation-item" key={item.title}>
                  <summary><span className="calculation-number">{index + 1}</span><span><strong>{item.title}</strong><small>Chương {item.chapter}</small></span><span className="calculation-chevron">⌄</span></summary>
                  <div className="calculation-body">
                    <p className="calculation-prompt">{item.prompt}</p>
                    <h4>Hướng dẫn giải</h4>
                    <ol>{item.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                    <div className="calculation-answer"><strong>Kết quả:</strong> {item.answer}</div>
                  </div>
                </details>
              )) : <EmptyState title="Chưa có bài tính toán cho chương này" hint="Chương này thiên về phân tích khái niệm và tình huống; phần bài tập định lượng sẽ được bổ sung khi có dữ liệu bài tập phù hợp." />}
            </div>
          </div>
        )}
      </Card>

      <div className="theory-original-heading"><div><div className="eyebrow">Tài liệu hiện có</div><h2>Ghi chú lý thuyết chi tiết</h2></div><Badge>{filtered.length} chuyên đề</Badge></div>
      <div className="theory-layout">
        <Card className="theory-list-card">
          <div className="card-head"><h2>Danh sách chuyên đề</h2><Badge>{theory.length} mục</Badge></div>
          <label className="field"><span>Tìm ghi chú</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Từ khóa lý thuyết..." /></label>
          <div className="theory-list">
            {filtered.map((t) => (
              <button key={t.id} className={`theory-item ${selected?.id === t.id ? "active" : ""}`} onClick={() => setSelectedId(t.id)}>
                <div className="theory-chapter">Chương {t.chapter}</div><div className="theory-title">{t.title}</div><div className="theory-summary">{t.summary.slice(0, 180)}...</div>
              </button>
            ))}
            {filtered.length === 0 && <EmptyState title="Không tìm thấy" hint="Thử từ khóa khác." />}
          </div>
        </Card>
        <Card className="theory-reader">
          {selected ? <>
            <div className="reader-head"><div><div className="eyebrow">Chương {selected.chapter}</div><h2>{selected.title}</h2></div><Badge tone="info">{selected.source.name}</Badge></div>
            <div className="reader-meta"><span>Nguồn: {selected.source.name}</span><span>Nội dung: {selected.content.join(" ").length.toLocaleString("vi-VN")} ký tự</span></div>
            <div className="reader-content">{selected.content.flatMap((block, i) => renderBlocks(block).map((line, j) => {
              const isBullet = /^([-•▪●❑]|\+\s)/.test(line.trim());
              return <div key={`${i}-${j}`} className={isBullet ? "reader-bullet" : "reader-p"}>{line.trim()}</div>;
            }))}</div>
          </> : <EmptyState title="Chưa có ghi chú" hint="Chưa có tài liệu lý thuyết chi tiết cho chương này." />}
        </Card>
      </div>
    </div>
  );
}
