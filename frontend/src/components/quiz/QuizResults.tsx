import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, FileText, MinusCircle, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuizStore, type ActiveQuiz } from "@/store/quizStore";
import { cn } from "@/lib/utils";
import type { QuizResult } from "@/types/api";

const LETTERS = ["A", "B", "C", "D"];

function verdict(p: number) {
  if (p >= 90) return { title: "Outstanding!", text: "You really know this material." };
  if (p >= 70) return { title: "Great job", text: "A few pages are worth a quick review." };
  if (p >= 50) return { title: "Good effort", text: "Review the explanations below, then try again." };
  return { title: "Keep practising", text: "Open the cited pages in the workspace and ask the AI to explain them." };
}

/** Everything here comes from POST /quiz/submit: the server graded the answers. */
export function QuizResults({ quiz }: { quiz: ActiveQuiz }) {
  const { retry, exit } = useQuizStore();
  const result = quiz.result!;
  const [filter, setFilter] = useState<"all" | "wrong">("all");
  const v = verdict(result.percentage);
  const shown = filter === "wrong" ? result.results.filter((r) => !r.is_correct) : result.results;

  return (
    <div className="mx-auto max-w-3xl">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center gap-6 rounded-xl border border-border bg-surface p-8 text-center sm:flex-row sm:text-left"
      >
        <ScoreRing percentage={result.percentage} />
        <div className="flex-1">
          <h2 className="text-2xl font-semibold tracking-tight">{v.title}</h2>
          <p className="mt-1 text-muted">
            You got <span className="font-semibold text-foreground">{result.score} of {result.total}</span> correct on{" "}
            {quiz.filename}. {v.text}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button onClick={retry} variant="secondary">
              <RotateCcw /> Retry these questions
            </Button>
            <Button onClick={exit}>
              <Sparkles /> New quiz
            </Button>
          </div>
        </div>
      </motion.div>

      <div className="mb-3 mt-8 flex items-center justify-between">
        <h3 className="font-semibold">Review answers</h3>
        <div className="inline-flex rounded-lg border border-border p-0.5 text-xs">
          {(["all", "wrong"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={cn("rounded-md px-3 py-1 font-medium", filter === f ? "bg-surface-2 text-foreground" : "text-muted")}
            >
              {f === "all" ? `All (${result.total})` : `Wrong (${result.total - result.score})`}
            </button>
          ))}
        </div>
      </div>

      <ol className="flex flex-col gap-3">
        {shown.map((r) => (
          <ResultCard key={r.number} result={r} documentId={quiz.documentId} />
        ))}
        {shown.length === 0 && <p className="py-6 text-center text-muted">No wrong answers. Nice!</p>}
      </ol>
    </div>
  );
}

function ResultCard({ result: r, documentId }: { result: QuizResult; documentId: string }) {
  const skipped = r.your_answer === null;
  const Icon = r.is_correct ? CheckCircle2 : skipped ? MinusCircle : XCircle;

  return (
    <li className="rounded-lg border border-border bg-surface p-5">
      <div className="flex gap-3">
        <Icon className={cn("mt-0.5 size-5 shrink-0", r.is_correct ? "text-success" : skipped ? "text-muted" : "text-danger")} />
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-snug">
            {r.number}. {r.question}
          </p>
          <ul className="mt-3 flex flex-col gap-1.5">
            {r.options.map((option, i) => {
              const correct = i === r.correct_answer;
              const mine = i === r.your_answer;
              return (
                <li
                  key={i}
                  className={cn(
                    "flex items-start gap-2 rounded-md px-3 py-2 text-sm",
                    correct && "bg-success/10 text-foreground",
                    mine && !correct && "bg-danger/10",
                    !correct && !mine && "text-muted",
                  )}
                >
                  <span className="w-4 shrink-0 font-semibold">{LETTERS[i]}</span>
                  <span className="flex-1">{option}</span>
                  {correct && <span className="shrink-0 text-xs font-medium text-success">Correct</span>}
                  {mine && !correct && <span className="shrink-0 text-xs font-medium text-danger">Your answer</span>}
                </li>
              );
            })}
          </ul>
          {skipped && <p className="mt-2 text-xs text-muted">You skipped this question.</p>}
          {r.explanation && (
            <p className="mt-3 rounded-md border-l-2 border-accent/50 bg-surface-2/50 px-3 py-2 text-sm leading-relaxed text-muted">
              {r.explanation}
            </p>
          )}
          {r.page && (
            <Button asChild variant="link" size="sm" className="mt-2 h-auto px-0">
              <Link to={`/app/workspace/${documentId}?page=${r.page}`}>
                <FileText /> Review page {r.page} in the workspace
              </Link>
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}

function ScoreRing({ percentage }: { percentage: number }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const color = percentage >= 80 ? "hsl(var(--success))" : percentage >= 50 ? "hsl(var(--warning))" : "hsl(var(--danger))";
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="hsl(var(--surface-2))" strokeWidth="8" />
        <motion.circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - percentage / 100) }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-2xl font-semibold tabular-nums">{percentage}%</span>
    </div>
  );
}
