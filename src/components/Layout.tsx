import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { loadState, saveState } from "../lib/storage";

const NAV = [
  { hash: "dashboard", label: "Dashboard", icon: "▦" },
  { hash: "theory", label: "Lý thuyết", icon: "📘" },
  { hash: "bank", label: "Ngân hàng câu hỏi", icon: "🗂" },
  { hash: "practice", label: "Luyện tập", icon: "✏️" },
  { hash: "exam", label: "Thi thử", icon: "⏱" },
  { hash: "wrong", label: "Câu hỏi sai", icon: "⚠️" },
  { hash: "stats", label: "Thống kê", icon: "📊" },
  { hash: "sources", label: "Nguồn học liệu", icon: "🔗" },
];

function routeFromHash(): string {
  const h = window.location.hash.replace(/^#\/?/, "");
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
      // ignore
    }
  }, [key, state]);
  return [state, setState] as const;
}

export function Layout({ children, route, setRoute, totalQuestions }: { children: ReactNode; route: string; setRoute: (r: string) => void; totalQuestions: number }) {
  const [state, setState] = usePersistentState("qsp.ui.v1", { dark: false });

  useEffect(() => {
    document.documentElement.dataset.theme = state.dark ? "dark" : "light";
  }, [state.dark]);

  const toggleDark = () => setState((prev: { dark: boolean }) => ({ ...prev, dark: !prev.dark }));

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">KTCT</div>
          <div>
            <strong>Ôn tập Kinh tế chính trị</strong>
            <span>Ngân hàng {totalQuestions.toLocaleString("vi-VN")} câu</span>
          </div>
        </div>
        <nav>
          {NAV.map((n) => (
            <button
              key={n.hash}
              className={`nav-item ${route === n.hash ? "active" : ""}`}
              onClick={() => {
                window.location.hash = `/${n.hash}`;
                setRoute(n.hash);
              }}
            >
              <span>{n.icon}</span>
              {n.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button className="ghost-btn" onClick={toggleDark}>
            {state.dark ? "☀️ Chế độ sáng" : "🌙 Chế độ tối"}
          </button>
          <div className="sidebar-note">Dữ liệu lưu trực tiếp trong trình duyệt.</div>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
