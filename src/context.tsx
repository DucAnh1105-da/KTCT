import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import questionsData from "./data/questions.json";
import theoryData from "./data/theory.json";
import sourcesData from "./data/sources.json";
import type { AppState, Question, SourceItem, TheoryNote } from "./types";
import { loadState, saveState } from "./lib/storage";

interface StoreValue {
  state: AppState;
  setState: (fn: AppState | ((prev: AppState) => AppState)) => void;
  questions: Question[];
  theory: TheoryNote[];
  sources: SourceItem[];
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const value = useMemo(
    () => ({
      state,
      setState: (fn: AppState | ((prev: AppState) => AppState)) => setState(typeof fn === "function" ? (fn as (prev: AppState) => AppState) : fn),
      questions: questionsData.questions as Question[],
      theory: theoryData as TheoryNote[],
      sources: sourcesData as SourceItem[],
    }),
    [state],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore phải dùng bên trong StoreProvider");
  return ctx;
}
