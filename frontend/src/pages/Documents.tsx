import { useMemo, useState } from "react";
import { ArrowDownUp, FileText, Search, Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { UploadDropzone } from "@/components/documents/UploadDropzone";
import { UploadList } from "@/components/documents/UploadList";
import { DocumentList } from "@/components/documents/DocumentList";
import { DeleteDocumentDialog } from "@/components/documents/DeleteDocumentDialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useDocuments } from "@/hooks/useDocuments";
import { useUploadQueue } from "@/hooks/useUploadQueue";
import type { ApiError } from "@/lib/errors";
import type { DocumentSummary } from "@/types/api";

type SortKey = "newest" | "oldest" | "name" | "pages";

const SORTERS: Record<SortKey, (a: DocumentSummary, b: DocumentSummary) => number> = {
  newest: (a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""),
  oldest: (a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? ""),
  name: (a, b) => a.filename.localeCompare(b.filename),
  pages: (a, b) => b.page_count - a.page_count,
};

export default function Documents() {
  const documents = useDocuments();
  const uploads = useUploadQueue();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [toDelete, setToDelete] = useState<DocumentSummary | null>(null);

  // Search + sort happen in the browser: the list is small and already loaded.
  const visible = useMemo(() => {
    const list = documents.data?.documents ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((d) => d.filename.toLowerCase().includes(q)).sort(SORTERS[sort]);
  }, [documents.data, query, sort]);

  const total = documents.data?.count ?? 0;

  return (
    <>
      <PageHeader
        title="My Documents"
        description="Upload PDFs to chat with them, search them, and generate quizzes."
      />

      <UploadDropzone onFiles={uploads.uploadFiles} compact={total > 0} />
      <UploadList items={uploads.items} onDismiss={uploads.dismiss} onClear={uploads.clearFinished} />

      <section className="mt-8">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <h3 className="font-semibold">
            Library <span className="ml-1 text-muted">{documents.isSuccess && total}</span>
          </h3>
          <div className="flex gap-2 sm:ml-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name"
                className="h-9 pl-9"
                aria-label="Search documents"
              />
            </div>
            <label className="relative flex items-center">
              <span className="sr-only">Sort by</span>
              <ArrowDownUp className="pointer-events-none absolute left-3 size-4 text-muted" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="h-9 appearance-none rounded-md border border-border bg-surface-2/60 pl-9 pr-8 text-sm focus-visible:border-accent focus-visible:outline-none"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="name">Name A–Z</option>
                <option value="pages">Most pages</option>
              </select>
            </label>
          </div>
        </div>

        {documents.isPending ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : documents.isError ? (
          <ErrorState message={(documents.error as ApiError).message} onRetry={() => documents.refetch()} />
        ) : total === 0 ? (
          <EmptyState
            icon={Upload}
            title="No documents yet"
            description="Upload your first PDF above. It takes a few seconds to extract the text and build the search index."
          />
        ) : visible.length === 0 ? (
          <EmptyState icon={FileText} title="No matches" description={`No document name contains "${query}".`} />
        ) : (
          <DocumentList documents={visible} onDelete={setToDelete} />
        )}
      </section>

      <DeleteDocumentDialog document={toDelete} onClose={() => setToDelete(null)} />
    </>
  );
}
