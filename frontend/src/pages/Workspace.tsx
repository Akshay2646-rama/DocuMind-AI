import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { ChevronLeft, FileText, Loader2, MessageSquareText, Upload } from "lucide-react";
import { PdfViewer } from "@/components/workspace/PdfViewer";
import { PageSidebar } from "@/components/workspace/PageSidebar";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocuments } from "@/hooks/useDocuments";
import { useDocumentText, usePdf } from "@/hooks/useWorkspaceData";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ApiError } from "@/lib/errors";

export default function Workspace() {
  const { documentId } = useParams();
  return documentId ? <DocumentWorkspace key={documentId} documentId={documentId} /> : <DocumentPicker />;
}

/** /app/workspace with no document chosen: pick one. */
function DocumentPicker() {
  const documents = useDocuments();
  const docs = documents.data?.documents ?? [];

  return (
    <>
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight">AI Workspace</h2>
        <p className="mt-1 text-muted">Choose a document to read and chat with.</p>
      </div>
      {documents.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : documents.isError ? (
        <ErrorState message={(documents.error as ApiError).message} onRetry={() => documents.refetch()} />
      ) : docs.length === 0 ? (
        <EmptyState
          icon={Upload}
          title="No documents yet"
          description="Upload a PDF first, then open it here."
          action={
            <Button asChild>
              <Link to="/app/documents">Upload a PDF</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {docs.map((doc) => (
            <Link
              key={doc.document_id}
              to={`/app/workspace/${doc.document_id}`}
              className="group flex gap-3 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-accent/40"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-danger/10 text-danger">
                <FileText className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-medium group-hover:text-accent">{doc.filename}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {doc.page_count} pages · {timeAgo(doc.created_at)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

/** The 3-panel workspace for one document. */
function DocumentWorkspace({ documentId }: { documentId: string }) {
  const navigate = useNavigate();
  const pdf = usePdf(documentId);
  const text = useDocumentText(documentId);
  const reset = useWorkspaceStore((s) => s.reset);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [mobileTab, setMobileTab] = useState<"pdf" | "chat">("pdf");
  const target = useWorkspaceStore((s) => s.target);

  useEffect(() => reset, [reset]); // forget page/highlight when leaving

  // ?page=12 in the URL (from "Review page 12" in quiz results): jump there once the PDF is ready.
  const [params] = useSearchParams();
  const jumpTo = useWorkspaceStore((s) => s.jumpTo);
  const startPage = Number(params.get("page"));
  useEffect(() => {
    if (pdf.data && startPage >= 1 && startPage <= pdf.data.numPages) {
      const timer = setTimeout(() => jumpTo(startPage), 300); // let the viewer measure itself first
      return () => clearTimeout(timer);
    }
  }, [pdf.data, startPage, jumpTo]);
  // On phones, clicking a citation in the chat switches to the PDF tab.
  useEffect(() => {
    if (target) setMobileTab("pdf");
  }, [target]);

  const filename = text.data?.filename ?? "Document";
  const error = (pdf.error ?? text.error) as ApiError | null;

  if (error) {
    return (
      <div className="flex flex-col gap-4">
        <Button variant="ghost" size="sm" className="self-start" onClick={() => navigate("/app/workspace")}>
          <ChevronLeft /> All documents
        </Button>
        <ErrorState
          message={error.status === 404 ? "This document does not exist or was deleted." : error.message}
          onRetry={error.status === 404 ? undefined : () => (pdf.refetch(), text.refetch())}
        />
      </div>
    );
  }

  const viewer = pdf.data ? (
    <PdfViewer pdf={pdf.data} pageTexts={text.data?.pages} />
  ) : (
    <div className="flex h-full items-center justify-center gap-2 text-muted">
      <Loader2 className="size-4 animate-spin text-accent" /> Loading PDF…
    </div>
  );

  return (
    // Fills the screen under the top bar (AppShell removes its padding on this page).
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-border bg-surface px-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/app/workspace" aria-label="All documents">
            <ChevronLeft />
          </Link>
        </Button>
        <FileText className="size-4 shrink-0 text-danger" />
        <span className="truncate text-sm font-medium" title={filename}>
          {filename}
        </span>
        {!isDesktop && (
          <div className="ml-auto flex rounded-md bg-surface-2 p-0.5" role="tablist">
            {(["pdf", "chat"] as const).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={mobileTab === tab}
                onClick={() => setMobileTab(tab)}
                className={cn(
                  "flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium",
                  mobileTab === tab ? "bg-background text-foreground shadow" : "text-muted",
                )}
              >
                {tab === "pdf" ? <FileText className="size-3.5" /> : <MessageSquareText className="size-3.5" />}
                {tab === "pdf" ? "Document" : "Chat"}
              </button>
            ))}
          </div>
        )}
      </div>

      {isDesktop ? (
        // autoSaveId remembers the panel sizes you drag to.
        <PanelGroup direction="horizontal" autoSaveId="documind-workspace" className="min-h-0 flex-1">
          <Panel defaultSize={14} minSize={10} maxSize={25} collapsible>
            {pdf.data ? <PageSidebar documentId={documentId} pdf={pdf.data} /> : <div className="h-full bg-surface" />}
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={50} minSize={30}>
            {viewer}
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={36} minSize={25}>
            <ChatPanel documentId={documentId} filename={filename} />
          </Panel>
        </PanelGroup>
      ) : (
        <div className="min-h-0 flex-1">
          {/* Both stay mounted so switching tabs keeps scroll position and a streaming answer. */}
          <div className={cn("h-full", mobileTab !== "pdf" && "hidden")}>{viewer}</div>
          <div className={cn("h-full", mobileTab !== "chat" && "hidden")}>
            <ChatPanel documentId={documentId} filename={filename} />
          </div>
        </div>
      )}
    </div>
  );
}

function ResizeHandle() {
  return (
    <PanelResizeHandle className="group relative w-px bg-border transition-colors hover:bg-accent data-[resize-handle-state=drag]:bg-accent">
      <span className="absolute inset-y-0 -left-1 -right-1" />
    </PanelResizeHandle>
  );
}
