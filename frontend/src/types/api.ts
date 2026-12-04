// These types copy the exact JSON shapes returned by the FastAPI backend.
// If the backend changes a field, change it here and TypeScript shows every place that breaks.

export interface User {
  id: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Credentials {
  email: string;
  password: string;
}

/** FastAPI error body: a string, or a list of field errors for 422. */
export interface ApiErrorBody {
  detail?: string | { loc: (string | number)[]; msg: string; type: string }[];
}

// ---------- Documents ----------

export interface DocumentSummary {
  document_id: string;
  filename: string;
  page_count: number;
  chunk_count: number;
  /** ISO date string, e.g. "2026-12-04T15:10:00+05:30" */
  created_at: string | null;
}

export interface DocumentsResponse {
  count: number;
  documents: DocumentSummary[];
}

export interface PageText {
  page: number;
  text: string;
}

export interface DocumentDetail {
  document_id: string;
  filename: string;
  page_count: number;
  pages: PageText[];
}

export interface UploadResponse {
  document_id: string;
  filename: string;
  page_count: number;
  chunk_count: number;
  total_characters: number;
  preview: PageText[];
  message: string;
}

export interface DeleteResponse {
  message: string;
  document_id: string;
}

// ---------- Analytics ----------

export interface AnalyticsSummary {
  quizzes_taken: number;
  average_score: number;
  best_score: number;
}

export interface RecentAttempt {
  date: string;
  score: number;
  total: number;
  percentage: number;
  filename: string;
}

export interface DocumentPerformance {
  document_id: string;
  filename: string;
  quizzes_taken: number;
  average_score: number;
}

export interface WeakPage {
  document_id: string;
  filename: string;
  page: number | null;
  wrong: number;
  asked: number;
}

export interface AnalyticsResponse {
  summary: AnalyticsSummary;
  recent_attempts: RecentAttempt[];
  per_document: DocumentPerformance[];
  weak_pages: WeakPage[];
  suggestions: string[];
}

// ---------- Chat ----------

export interface Source {
  page: number;
  similarity: number;
  /** first 150 characters of the matching chunk */
  preview: string;
}

/** One line of the NDJSON stream from POST /chat/{id}/stream */
export type StreamEvent =
  | { type: "sources"; sources: Source[] }
  | { type: "token"; text: string }
  | { type: "error"; message: string };

// ---------- Quiz ----------

/** A question as the server sends it before grading: no correct answer included. */
export interface QuizQuestion {
  number: number;
  question: string;
  options: string[];
}

export interface QuizGenerateResponse {
  quiz_id: string;
  questions: QuizQuestion[];
}

export interface QuizResult {
  number: number;
  question: string;
  options: string[];
  your_answer: number | null;
  correct_answer: number;
  is_correct: boolean;
  explanation: string;
  page: number | null;
}

export interface QuizSubmitResponse {
  quiz_id: string;
  score: number;
  total: number;
  percentage: number;
  results: QuizResult[];
}
