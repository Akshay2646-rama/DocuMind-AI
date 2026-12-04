import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { QuizQuestion, QuizSubmitResponse } from "@/types/api";

export interface ActiveQuiz {
  quizId: string;
  documentId: string;
  filename: string;
  questions: QuizQuestion[];
  answers: (number | null)[];
  current: number;
  result: QuizSubmitResponse | null;
}

interface QuizState {
  quiz: ActiveQuiz | null;
  start: (quiz: Omit<ActiveQuiz, "answers" | "current" | "result">) => void;
  answer: (questionIndex: number, option: number) => void;
  goTo: (index: number) => void;
  finish: (result: QuizSubmitResponse) => void;
  /** Take the same questions again (the server lets you resubmit a quiz). */
  retry: () => void;
  exit: () => void;
}

/**
 * The quiz being taken. Saved in sessionStorage so a refresh doesn't lose your answers.
 * It never contains correct answers until the server returns the graded result.
 */
export const useQuizStore = create<QuizState>()(
  persist(
    (set) => ({
      quiz: null,
      start: (q) => set({ quiz: { ...q, answers: q.questions.map(() => null), current: 0, result: null } }),
      answer: (i, option) =>
        set((s) =>
          s.quiz && !s.quiz.result
            ? { quiz: { ...s.quiz, answers: s.quiz.answers.map((a, j) => (j === i ? option : a)) } }
            : s,
        ),
      goTo: (index) =>
        set((s) => (s.quiz ? { quiz: { ...s.quiz, current: Math.max(0, Math.min(index, s.quiz.questions.length - 1)) } } : s)),
      finish: (result) => set((s) => (s.quiz ? { quiz: { ...s.quiz, result } } : s)),
      retry: () =>
        set((s) => (s.quiz ? { quiz: { ...s.quiz, answers: s.quiz.questions.map(() => null), current: 0, result: null } } : s)),
      exit: () => set({ quiz: null }),
    }),
    { name: "documind-quiz", storage: createJSONStorage(() => sessionStorage) },
  ),
);
