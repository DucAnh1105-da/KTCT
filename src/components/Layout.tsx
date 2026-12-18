import { useEffect, useState } from "react";
import type { ReactNode } from "react";

const NAV = [
  { hash: "dashboard", label: "Trang chủ", icon: "⌂" },
  { hash: "theory", label: "Lý thuyết", icon: "📘" },
  { hash: "bank", label: "Ngân hàng", icon: "🗂" },
  { hash: "practice", label: "Luyện tập", icon: "✏️" },
  { hash: "exam", label: "Thi thử", icon: "⏱" },
  { hash: "wrong", label: "Câu sai", icon: "⚠️" },
  { hash: "stats", label: "Thống kê", icon: "📊" },
  { hash: "sources", label: "Học liệu", icon: "🔗" },
];
const MOBILE_NAV = ["dashboard", "theory", "bank", "practice", "exam"];

function routeFromHash(): string {
  const h = window.location.hash.replace(/^#\/?/, "").split("?")[0];
  return NAV.some((n) => n.hash === h) ? h : "dashboard";
}

export function useRoute() {
  const [route, setRoute] = useState(routeFromHash);
  useEffect(() => {
    const onHash = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  return [route, setRoute] as const;
}

export function usePersistentState<T>(key: string, initial: T) {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Ignore unavailable or full local storage.
    }
  }, [key, state]);
  return [state, setState] as const;
}

export function Layout({ children, route, setRoute, totalQuestions }: { children: ReactNode; route: string; setRoute: (r: string) => void; totalQuestions: number }) {
  const [state, setState] = usePersistentState("qsp.ui.v1", { dark: false });
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = state.dark ? "dark" : "light";
  }, [state.dark]);
  useEffect(() => setMoreOpen(false), [route]);

  const navigate = (hash: string) => {
    window.location.hash = `/${hash}`;
    setRoute(hash);
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  };
  const toggleDark = () => setState((prev: { dark: boolean }) => ({ ...prev, dark: !prev.dark }));
  const moreItems = NAV.filter((n) => !MOBILE_NAV.includes(n.hash));

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">KTCT</div>
          <div>
            <strong>Ôn tập Kinh tế chính trị</strong>
            <span>{totalQuestions.toLocaleString("vi-VN")} câu hỏi · Mác–Lênin</span>
          </div>
        </div>
        <nav aria-label="Điều hướng chính">
          {NAV.map((n) => (
            <button key={n.hash} className={`nav-item ${route === n.hash ? "active" : ""}`} aria-current={route === n.hash ? "page" : undefined} onClick={() => navigate(n.hash)}>
              <span>{n.icon}</span>{n.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button className="ghost-btn" onClick={toggleDark}>{state.dark ? "☀️ Chế độ sáng" : "🌙 Chế độ tối"}</button>
          <div className="sidebar-note">Tiến độ được lưu trên thiết bị này.</div>
        </div>
      </aside>
      <main className="main">{children}</main>
      <nav className="mobile-nav" aria-label="Điều hướng trên điện thoại">
        {NAV.filter((n) => MOBILE_NAV.includes(n.hash)).map((n) => (
          <button key={n.hash} className={`mobile-nav-item ${route === n.hash ? "active" : ""}`} aria-current={route === n.hash ? "page" : undefined} onClick={() => navigate(n.hash)}>
            <span className="mobile-nav-icon">{n.icon}</span><span>{n.label}</span>
          </button>
        ))}
        <div className="mobile-more-wrap">
          <button className={`mobile-nav-item ${moreItems.some((n) => n.hash === route) ? "active" : ""}`} aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)}>
            <span className="mobile-nav-icon">•••</span><span>Thêm</span>
          </button>
          {moreOpen && <div className="mobile-more-menu">
            {moreItems.map((n) => <button key={n.hash} className={route === n.hash ? "active" : ""} onClick={() => navigate(n.hash)}><span>{n.icon}</span>{n.label}</button>)}
            <button onClick={toggleDark}><span>{state.dark ? "☀️" : "🌙"}</span>{state.dark ? "Chế độ sáng" : "Chế độ tối"}</button>
          </div>}
        </div>
      </nav>
    </div>
  );
}
