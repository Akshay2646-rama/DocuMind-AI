import { useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, BookOpenCheck, Clock, Lightbulb, Target, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { StatCard } from "@/components/overview/StatCard";
import { ScoreTrendChart } from "@/components/analytics/ScoreTrendChart";
import { AttemptsTable } from "@/components/analytics/AttemptsTable";
import { DocumentScoresChart } from "@/components/analytics/DocumentScoresChart";
import { WeakPagesTable } from "@/components/analytics/WeakPagesTable";
import { useAnalytics } from "@/hooks/useAnalytics";
import { cn } from "@/lib/utils";
import type { ApiError } from "@/lib/errors";

/** Every number and chart on this page comes from GET /analytics. Nothing is hardcoded. */
export default function Analytics() {
  const analytics = useAnalytics();
  const [view, setView] = useState<"chart" | "table">("chart");

  const header = (
    <PageHeader
      title="Analytics"
      description="How your quiz scores are going, and which pages to revise."
      actions={
        <Button asChild>
          <Link to="/app/quiz">
            <BookOpenCheck /> Take a quiz
          </Link>
        </Button>
      }
    />
  );

  if (analytics.isPending) {
    return (
      <>
        {header}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[104px]" />
          ))}
        </div>
        <Skeleton className="mt-6 h-80" />
      </>
    );
  }

  if (analytics.isError) {
    return (
      <>
        {header}
        <ErrorState message={(analytics.error as ApiError).message} onRetry={() => analytics.refetch()} />
      </>
    );
  }

  const { summary, recent_attempts, per_document, weak_pages, suggestions } = analytics.data;

  if (summary.quizzes_taken === 0) {
    return (
      <>
        {header}
        <EmptyState
          icon={BarChart3}
          title="No quiz results yet"
          description="Take your first quiz and your scores, trends and weak pages will appear here."
          action={
            <Button asChild>
              <Link to="/app/quiz">Take your first quiz</Link>
            </Button>
          }
        />
      </>
    );
  }

  // Latest score vs the overall average: both numbers come from the server.
  const latest = recent_attempts[recent_attempts.length - 1];
  const diff = latest ? latest.percentage - summary.average_score : 0;
  const TrendIcon = diff >= 0 ? TrendingUp : TrendingDown;

  return (
    <>
      {header}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Quizzes taken" value={summary.quizzes_taken} icon={BookOpenCheck} />
        <StatCard label="Average score" value={`${summary.average_score}%`} icon={Target} />
        <StatCard label="Best score" value={`${summary.best_score}%`} icon={Trophy} />
        <StatCard
          label="Latest score"
          value={latest ? `${latest.percentage}%` : "–"}
          icon={Clock}
          hint={latest ? `${diff >= 0 ? "+" : ""}${diff} points vs your average` : undefined}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card className="min-w-0">
          <CardHeader className="flex-row items-start justify-between space-y-0 pb-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                Score trend
                {latest && recent_attempts.length > 1 && (
                  <TrendIcon className={cn("size-4", diff >= 0 ? "text-success" : "text-warning")} aria-hidden />
                )}
              </CardTitle>
              <CardDescription>Your last {recent_attempts.length} quizzes, oldest on the left</CardDescription>
            </div>
            <div className="flex rounded-md border border-border p-0.5 text-xs" role="tablist" aria-label="Score trend view">
              {(["chart", "table"] as const).map((v) => (
                <button
                  key={v}
                  role="tab"
                  aria-selected={view === v}
                  onClick={() => setView(v)}
                  className={cn(
                    "rounded px-2.5 py-1 capitalize transition-colors",
                    view === v ? "bg-surface-2 text-foreground" : "text-muted hover:text-foreground",
                  )}
                >
                  {v}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {view === "chart" ? (
              <ScoreTrendChart attempts={recent_attempts} average={summary.average_score} />
            ) : (
              <AttemptsTable attempts={recent_attempts} />
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="pb-4">
            <CardTitle>Average score by document</CardTitle>
            <CardDescription>Across all your quizzes on each PDF</CardDescription>
          </CardHeader>
          <CardContent>
            <DocumentScoresChart documents={per_document} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card className="min-w-0">
          <CardHeader className="pb-4">
            <CardTitle>Weak pages</CardTitle>
            <CardDescription>Pages behind the questions you miss most. Click Review to open that page.</CardDescription>
          </CardHeader>
          <CardContent>
            {weak_pages.length === 0 ? (
              <p className="py-6 text-center text-muted">No weak pages. You have answered every question correctly so far!</p>
            ) : (
              <WeakPagesTable pages={weak_pages} />
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="size-4 text-warning" /> What to study next
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-3">
              {suggestions.map((tip) => (
                <li key={tip} className="flex gap-2 leading-relaxed">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
