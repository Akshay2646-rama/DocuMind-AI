import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { quizService } from "@/services/quizService";
import { useQuizStore, type ActiveQuiz } from "@/store/quizStore";
import { cn } from "@/lib/utils";
import type { ApiError } from "@/lib/errors";

const LETTERS = ["A", "B", "C", "D"];

/** One question at a time. The browser only knows the questions, never the answers. */
export function QuizRunner({ quiz }: { quiz: ActiveQuiz }) {
  const { answer, goTo, finish, exit } = useQuizStore();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  const total = quiz.questions.length;
  const index = quiz.current;
  const question = quiz.questions[index];
  const chosen = quiz.answers[index];
  const answered = quiz.answers.filter((a) => a !== null).length;
  const isLast = index === total - 1;

  const submit = useMutation({
    mutationFn: () => quizService.submit(quiz.quizId, quiz.answers),
    onSuccess: (result) => {
      finish(result);
      queryClient.invalidateQueries({ queryKey: ["analytics"] }); // new attempt -> new stats
    },
    onError: (error: ApiError) => toast.error("Could not submit", { description: error.message }),
  });

  const trySubmit = () => (answered < total ? setConfirmOpen(true) : submit.mutate());

  // Keyboard: 1-4 or A-D choose, arrows move between questions.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirmOpen || confirmExit || (e.target as HTMLElement).tagName === "INPUT") return;
      const key = e.key.toLowerCase();
      const n = "1234".indexOf(key) !== -1 ? Number(key) - 1 : "abcd".indexOf(key);
      if (n >= 0 && n < question.options.length) answer(index, n);
      else if (e.key === "ArrowRight" && !isLast) goTo(index + 1);
      else if (e.key === "ArrowLeft" && index > 0) goTo(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, goTo, index, isLast, question.options.length, confirmOpen, confirmExit]);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setConfirmExit(true)} aria-label="Quit quiz">
          <X />
        </Button>
        <div className="flex-1">
          <div className="mb-1.5 flex justify-between text-xs text-muted">
            <span className="truncate">{quiz.filename}</span>
            <span className="shrink-0 tabular-nums">
              {answered} of {total} answered
            </span>
          </div>
          <Progress value={(answered / total) * 100} />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.18 }}
          className="rounded-xl border border-border bg-surface p-6 md:p-8"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-accent">
            Question {index + 1} of {total}
          </p>
          <h2 className="mt-3 text-lg font-semibold leading-snug">{question.question}</h2>

          <div className="mt-6 flex flex-col gap-2.5" role="radiogroup" aria-label="Answer options">
            {question.options.map((option, i) => (
              <button
                key={i}
                role="radio"
                aria-checked={chosen === i}
                onClick={() => answer(index, i)}
                className={cn(
                  "flex items-start gap-3 rounded-lg border p-4 text-left transition-all",
                  chosen === i ? "border-accent bg-accent/10 ring-1 ring-accent" : "border-border hover:border-muted/50 hover:bg-surface-2",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold",
                    chosen === i ? "border-accent bg-accent text-accent-foreground" : "border-border text-muted",
                  )}
                >
                  {chosen === i ? <Check className="size-3.5" /> : LETTERS[i]}
                </span>
                <span className="pt-0.5">{option}</span>
              </button>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => goTo(index - 1)} disabled={index === 0}>
          <ArrowLeft /> Previous
        </Button>

        {/* Dots: jump to any question; filled = answered */}
        <div className="hidden items-center gap-1.5 sm:flex" aria-label="Questions">
          {quiz.questions.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Question ${i + 1}${quiz.answers[i] !== null ? " (answered)" : ""}`}
              aria-current={i === index}
              className={cn(
                "size-2.5 rounded-full transition-all",
                i === index ? "w-6 bg-accent" : quiz.answers[i] !== null ? "bg-accent/50" : "bg-surface-2 ring-1 ring-border",
              )}
            />
          ))}
        </div>

        {isLast ? (
          <Button onClick={trySubmit} loading={submit.isPending}>
            Submit quiz
          </Button>
        ) : (
          <Button onClick={() => goTo(index + 1)}>
            Next <ArrowRight />
          </Button>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-muted">Tip: press 1–4 to answer, ← → to move</p>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit with unanswered questions?</DialogTitle>
            <DialogDescription>
              You answered {answered} of {total}. Skipped questions count as wrong.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => {
                setConfirmOpen(false);
                goTo(quiz.answers.findIndex((a) => a === null));
              }}
            >
              Go to first unanswered
            </Button>
            <Button
              loading={submit.isPending}
              onClick={() => submit.mutate(undefined, { onSettled: () => setConfirmOpen(false) })}
            >
              Submit anyway
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmExit} onOpenChange={setConfirmExit}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quit this quiz?</DialogTitle>
            <DialogDescription>Your answers will be lost and nothing is saved to your analytics.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirmExit(false)}>
              Keep going
            </Button>
            <Button variant="danger" onClick={exit}>
              Quit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
