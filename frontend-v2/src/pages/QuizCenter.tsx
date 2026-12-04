import { PageHeader } from "@/components/layout/PageHeader";
import { QuizSetup } from "@/components/quiz/QuizSetup";
import { QuizRunner } from "@/components/quiz/QuizRunner";
import { QuizResults } from "@/components/quiz/QuizResults";
import { useQuizStore } from "@/store/quizStore";

/** Three screens, decided by the quiz state: setup -> taking -> results. */
export default function QuizCenter() {
  const quiz = useQuizStore((s) => s.quiz);

  if (quiz?.result) return <QuizResults quiz={quiz} />;
  if (quiz) return <QuizRunner quiz={quiz} />;
  return (
    <>
      <PageHeader title="Quiz Center" description="Test yourself on any document. The server grades your answers." />
      <QuizSetup />
    </>
  );
}
