import { http } from "./http";
import type { QuizGenerateResponse, QuizSubmitResponse } from "@/types/api";

export const quizService = {
  /** The AI writes the questions, which can take 10-60 seconds. */
  async generate(documentId: string, numQuestions: number): Promise<QuizGenerateResponse> {
    const { data } = await http.post<QuizGenerateResponse>(
      "/quiz/generate",
      { document_id: documentId, num_questions: numQuestions },
      { timeout: 3 * 60_000 },
    );
    return data;
  },

  /** answers[i] = chosen option index (0-3) for question i, or null if skipped. The server grades. */
  async submit(quizId: string, answers: (number | null)[]): Promise<QuizSubmitResponse> {
    const { data } = await http.post<QuizSubmitResponse>("/quiz/submit", { quiz_id: quizId, answers });
    return data;
  },
};
