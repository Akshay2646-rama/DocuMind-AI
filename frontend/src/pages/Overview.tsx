import { Link } from "react-router-dom";
import { ArrowRight, BookOpenCheck, FileText, Lightbulb, Sparkles, Target, Trophy, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { StatCard } from "@/components/overview/StatCard";
import { useDocuments } from "@/hooks/useDocuments";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useAuthStore } from "@/store/authStore";
import { timeAgo } from "@/lib/format";
import type { ApiError } from "@/lib/errors";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Every number here comes from GET /documents and GET /analytics. Nothing is made up. */
export default function Overview() {
  const email = useAuthStore((s) => s.user?.email ?? "");
  const documents = useDocuments();
  const analytics = useAnalytics();

  const docs = documents.data?.documents ?? [];
  const summary = analytics.data?.summary;
  const hasQuizzes = (summary?.quizzes_taken ?? 0) > 0;

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            {greeting()}, {email.split("@")[0]}
          </h2>
          <p className="mt-1 text-muted">Here is where your studying stands.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="secondary">
            <Link to="/app/documents">
              <Upload /> Upload PDF
            </Link>
          </Button>
          <Button asChild>
            <Link to="/app/workspace">
              <Sparkles /> Open workspace
            </Link>
          </Button>
        </div>
      </div>

      {analytics.isError && (
        <div className="mb-6">
          <ErrorState message={(analytics.error as ApiError).message} onRetry={() => analytics.refetch()} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Documents" value={documents.data?.count ?? 0} icon={FileText} loading={documents.isPending} />
        <StatCard label="Quizzes taken" value={summary?.quizzes_taken ?? 0} icon={BookOpenCheck} loading={analytics.isPending} />
        <StatCard
          label="Average score"
          value={hasQuizzes ? `${summary?.average_score}%` : "–"}
          icon={Target}
          loading={analytics.isPending}
        />
        <StatCard
          label="Best score"
          value={hasQuizzes ? `${summary?.best_score}%` : "–"}
          icon={Trophy}
          loading={analytics.isPending}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle>Recent documents</CardTitle>
            {docs.length > 0 && (
              <Button asChild variant="ghost" size="sm">
                <Link to="/app/documents">
                  View all <ArrowRight />
                </Link>
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {documents.isPending ? (
              <div className="flex flex-col gap-2">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : docs.length === 0 ? (
              <EmptyState
                icon={Upload}
                title="No documents yet"
                description="Upload a PDF to start chatting with it."
                action={
                  <Button asChild size="sm">
                    <Link to="/app/documents">Upload your first PDF</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="-mx-2 flex flex-col">
                {docs.slice(0, 5).map((doc) => (
                  <li key={doc.document_id}>
                    <Link
                      to={`/app/workspace/${doc.document_id}`}
                      className="group flex items-center gap-3 rounded-md px-2 py-2.5 hover:bg-surface-2"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-danger/10 text-danger">
                        <FileText className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{doc.filename}</p>
                        <p className="text-xs text-muted">
                          {doc.page_count} pages · {timeAgo(doc.created_at)}
                        </p>
                      </div>
                      <ArrowRight className="size-4 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="size-4 text-warning" /> What to study next
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.isPending ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {(analytics.data?.suggestions ?? []).map((tip) => (
                  <li key={tip} className="flex gap-2 leading-relaxed">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            )}
            {docs.length > 0 && (
              <Button asChild variant="secondary" size="sm" className="mt-5">
                <Link to="/app/quiz">
                  <BookOpenCheck /> Take a quiz
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
