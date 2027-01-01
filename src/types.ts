export type QuestionType = "single";

export type AnswerStatus = "co_dap_an" | "suy_luyen" | "chua_co_dap_an";

export interface QuestionSource {
  name: string;
  page: number | null;
  url: string | null;
}

export interface Question {
  id: string;
  sourceId: string;
  chapter: string;
  chapterLabel: string;
  topic: string;
  type: QuestionType;
  difficulty: "nhận biết" | "thông hiểu" | "vận dụng" | "vận dụng cao";
  question: string;
  options: string[];
  answer: number | null;
  explanation: string;
  solution: string | null;
  source: QuestionSource;
  verified: boolean;
  requiresReview: boolean;
  answerStatus: AnswerStatus;
  code: string | null;
}

export interface TheoryNote {
  id: string;
  chapter: string;
  title: string;
  summary: string;
  content: string[];
  source: QuestionSource;
  questionIds: string[];
}

export interface SourceItem {
  id: string;
  name: string;
  type: string;
  path: string;
  pages: number | null;
  questions: number;
  status: string;
  notes: string;
  url: string | null;
}

export interface SessionItem {
  question: Question;
  options: string[];
  correctIndex: number;
  selectedIndex: number | null;
  flagged: boolean;
}

export interface Attempt {
  id: string;
  mode: "practice" | "exam";
  startedAt: number;
  finishedAt: number;
  items: Array<{
    questionId: string;
    selectedIndex: number | null;
    correctIndex: number;
    correct: boolean | null;
    selfCorrect: boolean | null;
    flagged: boolean;
  }>;
  meta: {
    chapters: string[];
    types: string[];
    count: number;
    timeSec: number;
    shuffleOptions: boolean;
  };
}

export interface CardState {
  ease: number;
  interval: number;
  reps: number;
  lapses: number;
  lastSeen: number | null;
  due: number | null;
}

export interface QuestionHistory {
  correctCount: number;
  wrongCount: number;
  answeredCount: number;
  lastWrong: number;
  firstWrong: number;
  lastCorrect: number | null;
  lastAnsweredAt: number;
  lastAnswerCorrect: boolean | null;
}

export interface VideoProgressEntry {
  watched: boolean;
  saved: boolean;
  lastPlayedAt: number | null;
  updatedAt: number;
}

export interface VideoProgressState {
  version: 1;
  entries: Record<string, VideoProgressEntry>;
}

export interface AppState {
  attempts: Attempt[];
  performance?: Record<string, QuestionHistory>;
  cards: Record<string, CardState>;
  mastered: string[];
  settings: {
    dark: boolean;
    immediateFeedback: boolean;
  };
  videoProgress?: VideoProgressState;
}
