import { memo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AlertCircle, Check, Copy, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { CitationChip } from "./CitationChip";
import { linkCitations } from "@/lib/citations";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/store/chatStore";
import type { Source } from "@/types/api";

interface Props {
  message: ChatMessage;
  isLast: boolean;
  onRegenerate: () => void;
  canRegenerate: boolean;
}

export const MessageBubble = memo(function MessageBubble({ message, isLast, onRegenerate, canRegenerate }: Props) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-accent px-4 py-2.5 text-accent-foreground">
          {message.content}
        </div>
      </div>
    );
  }
  return <AssistantMessage message={message} isLast={isLast} onRegenerate={onRegenerate} canRegenerate={canRegenerate} />;
});

function AssistantMessage({ message, isLast, onRegenerate, canRegenerate }: Props) {
  const jumpTo = useWorkspaceStore((s) => s.jumpTo);
  const [copied, setCopied] = useState(false);
  const streaming = message.status === "streaming";
  const sources = message.sources ?? [];

  /** Jump to a page and highlight the matching source passage, if we have one for that page. */
  const openPage = (page: number) => jumpTo(page, sources.find((s) => s.page === page)?.preview);

  const copy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    toast.success("Answer copied");
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex gap-3">
      <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
        <Sparkles className="size-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        {/* Waiting for the first word: retrieval + model start-up */}
        {streaming && !message.content && (
          <div className="flex items-center gap-2 py-1.5 text-muted">
            <span className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span key={i} className="size-1.5 animate-bounce rounded-full bg-accent" style={{ animationDelay: `${i * 120}ms` }} />
              ))}
            </span>
            {sources.length ? `Found ${sources.length} relevant passages, writing answer…` : "Searching the document…"}
          </div>
        )}

        {message.content && (
          <div className={cn("prose-chat leading-relaxed", streaming && "streaming-cursor")}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                // "[Page 12](#page-12)" links become clickable citation chips.
                a: ({ href, children }) => {
                  const page = href?.match(/^#page-(\d+)$/)?.[1];
                  if (page) return <CitationChip page={Number(page)} onClick={() => openPage(Number(page))} />;
                  return (
                    <a href={href} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-2">
                      {children}
                    </a>
                  );
                },
              }}
            >
              {linkCitations(message.content)}
            </ReactMarkdown>
          </div>
        )}

        {message.status === "error" && (
          <div role="alert" className="mt-2 flex items-start gap-2 rounded-md border border-danger/30 bg-danger/10 p-3 text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span className="flex-1">{message.error}</span>
          </div>
        )}
        {message.status === "stopped" && <p className="mt-1 text-xs text-muted">Stopped.</p>}

        {!streaming && sources.length > 0 && <SourceList sources={sources} onOpen={(s) => jumpTo(s.page, s.preview)} />}

        {!streaming && (
          <div className="mt-2 flex items-center gap-1 text-muted">
            {message.content && (
              <button onClick={copy} className="rounded-md p-1.5 hover:bg-surface-2 hover:text-foreground" aria-label="Copy answer" title="Copy">
                {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
              </button>
            )}
            {isLast && canRegenerate && (
              <button onClick={onRegenerate} className="flex items-center gap-1 rounded-md p-1.5 text-xs hover:bg-surface-2 hover:text-foreground" aria-label="Regenerate answer" title="Regenerate">
                <RotateCcw className="size-3.5" /> {message.status === "error" ? "Try again" : ""}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** The passages the backend retrieved (the "sources" event), best match first. */
function SourceList({ sources, onOpen }: { sources: Source[]; onOpen: (s: Source) => void }) {
  const [open, setOpen] = useState(false);
  const unique = sources.filter((s, i) => sources.findIndex((x) => x.page === s.page) === i);

  return (
    <div className="mt-3">
      <button onClick={() => setOpen((o) => !o)} className="text-xs font-medium text-muted hover:text-foreground" aria-expanded={open}>
        {open ? "Hide" : "Show"} {sources.length} sources · pages {unique.map((s) => s.page).join(", ")}
      </button>
      {open && (
        <ul className="mt-2 flex flex-col gap-2">
          {sources.map((s, i) => (
            <li key={i}>
              <button
                onClick={() => onOpen(s)}
                className="w-full rounded-md border border-border bg-surface p-2.5 text-left text-xs transition-colors hover:border-accent/40"
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-medium text-accent">Page {s.page}</span>
                  <span className="tabular-nums text-muted">{Math.round(s.similarity * 100)}% match</span>
                </div>
                <p className="line-clamp-2 text-muted">{s.preview}…</p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
