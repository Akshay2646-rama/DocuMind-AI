import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { BookOpenCheck, FileText, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocuments } from "@/hooks/useDocuments";
import { useAnalytics } from "@/hooks/useAnalytics";
import { quizService } from "@/services/quizService";
import { useQuizStore } from "@/store/quizStore";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ApiError } from "@/lib/errors";

const COUNTS = [3, 5, 10]; // backend allows 1-10

export function QuizSetup() {
  const documents = useDocuments();
  const analytics = useAnalytics();
  const start = useQuizStore((s) => s.start);
  const [params] = useSearchParams();
  const docs = documents.data?.documents ?? [];
  const [documentId, setDocumentId] = useState<string>(params.get("document") ?? "");
  const [count, setCount] = useState(5);

  // Pre-select: the document from the URL (?document=...), else the newest one.
  useEffect(() => {
    if (!documentId && docs.length) setDocumentId(docs[0].document_id);
  }, [docs, documentId]);

  const selected = docs.find((d) => d.document_id === documentId);

  const generate = useMutation({
    mutationFn: () => quizService.generate(documentId, count),
    onSuccess: (data) => {
      start({ quizId: data.quiz_id, documentId, filename: selected?.filename ?? "", questions: data.questions });
    },
    onError: (error: ApiError) => toast.error("Could not create the quiz", { description: error.message }),
  });

  if (generate.isPending) return <Generating count={count} filename={selected?.filename ?? ""} />;

  if (documents.isPending) return <Skeleton className="h-72" />;
  if (docs.length === 0) {
    return (
      <EmptyState
        icon={Upload}
        title="Upload a document first"
        description="Quizzes are generated from your PDFs."
        action={
          <Button asChild>
            <Link to="/app/documents">Upload a PDF</Link>
          </Button>
        }
      />
    );
  }

  const recent = [...(analytics.data?.recent_attempts ?? [])].reverse().slice(0, 5); // newest first

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-accent" /> Create a quiz
          </CardTitle>
          <CardDescription>The AI writes multiple-choice questions from your document. Answers stay hidden until you submit.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium">Document</legend>
            <div className="flex max-h-56 flex-col gap-2 overflow-auto">
              {docs.map((doc) => (
                <label
                  key={doc.document_id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors",
                    documentId === doc.document_id ? "border-accent bg-accent/10" : "border-border hover:bg-surface-2",
                  )}
                >
                  <input
                    type="radio"
                    name="document"
                    className="sr-only"
                    checked={documentId === doc.document_id}
                    onChange={() => setDocumentId(doc.document_id)}
                  />
                  <FileText className="size-4 shrink-0 text-danger" />
                  <span className="min-w-0 flex-1 truncate font-medium">{doc.filename}</span>
                  <span className="shrink-0 text-xs text-muted">{doc.page_count} pages</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-[13px] font-medium">Number of questions</legend>
            <div className="inline-flex rounded-lg border border-border bg-surface-2/50 p-1">
              {COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCount(n)}
                  aria-pressed={count === n}
                  className={cn(
                    "rounded-md px-5 py-1.5 text-sm font-medium tabular-nums transition-colors",
                    count === n ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground",
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>

          <Button size="lg" onClick={() => generate.mutate()} disabled={!documentId}>
            <BookOpenCheck /> Generate quiz
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent quizzes</CardTitle>
          <CardDescription>Your last attempts, from your analytics.</CardDescription>
        </CardHeader>
        <CardContent>
          {analytics.isPending ? (
            <Skeleton className="h-32" />
          ) : recent.length === 0 ? (
            <p className="text-muted">No quizzes yet. Your scores will appear here.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {recent.map((a, i) => (
                <li key={i} className="flex items-center gap-3 py-2.5">
                  <ScoreBadge percentage={a.percentage} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{a.filename}</p>
                    <p className="text-xs text-muted">
                      {a.score}/{a.total} correct · {formatDate(a.date)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function ScoreBadge({ percentage }: { percentage: number }) {
  const tone = percentage >= 80 ? "text-success bg-success/10" : percentage >= 50 ? "text-warning bg-warning/10" : "text-danger bg-danger/10";
  return <span className={cn("w-12 shrink-0 rounded-md py-1 text-center text-xs font-semibold tabular-nums", tone)}>{percentage}%</span>;
}

/** Shown while the AI writes the quiz. The elapsed time tells the user it is still working. */
function Generating({ count, filename }: { count: number; filename: string }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const stage = seconds < 3 ? "Picking passages from your document…" : seconds < 12 ? `Writing ${count} questions…` : "Checking options and explanations…";

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-surface px-6 py-20 text-center" role="status">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 2.4, ease: "linear" }}
        className="mb-6 flex size-14 items-center justify-center rounded-full border-2 border-accent/20 border-t-accent"
      >
        <Sparkles className="size-5 text-accent" />
      </motion.div>
      <h3 className="text-lg font-semibold">Creating your quiz</h3>
      <p className="mt-1 max-w-sm truncate text-muted">{filename}</p>
      <p className="mt-4 text-sm text-foreground">{stage}</p>
      <p className="mt-1 text-xs tabular-nums text-muted">{seconds}s · this can take up to a minute</p>
    </div>
  );
}
