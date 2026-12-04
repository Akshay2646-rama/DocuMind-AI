import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUp, Eraser, MessageSquareText, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MessageBubble } from "./MessageBubble";
import { useChat } from "@/hooks/useChat";

// Generic starter questions that work for any document. They are just shortcuts for typing.
const SUGGESTIONS = [
  "Summarize this document in 5 bullet points",
  "What are the main ideas?",
  "Explain the most important concept simply",
  "What examples does the author give?",
];

export function ChatPanel({ documentId, filename }: { documentId: string; filename: string }) {
  const { messages, streaming, send, regenerate, stop, clear } = useChat(documentId);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Follow the answer as it streams, unless the user scrolled up to read something.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const submit = (text: string) => {
    if (!text.trim() || streaming) return;
    stickToBottom.current = true;
    void send(text);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(input);
  };

  // Enter sends, Shift+Enter makes a new line.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit(input);
    }
  };

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-4">
        <MessageSquareText className="size-4 text-accent" />
        <span className="truncate text-sm font-medium">Ask about this document</span>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={clear} disabled={streaming}>
            <Eraser /> Clear
          </Button>
        )}
      </div>

      <div ref={scrollRef} onScroll={onScroll} className="flex-1 overflow-y-auto px-4 py-5" aria-live="polite">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-accent/10 text-accent">
              <MessageSquareText className="size-5" />
            </div>
            <h3 className="font-semibold">Chat with {filename}</h3>
            <p className="mt-1 max-w-xs text-muted">
              Answers come only from this document and cite their pages. Click a page to see it in the PDF.
            </p>
            <div className="mt-6 grid w-full max-w-sm gap-2">
              {SUGGESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => submit(q)}
                  className="rounded-lg border border-border bg-background px-3 py-2.5 text-left text-sm transition-colors hover:border-accent/40 hover:bg-accent/5"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {messages.map((m, i) => (
              <MessageBubble
                key={m.id}
                message={m}
                isLast={i === messages.length - 1}
                canRegenerate={!streaming}
                onRegenerate={regenerate}
              />
            ))}
          </div>
        )}
      </div>

      <form onSubmit={onSubmit} className="shrink-0 border-t border-border p-3">
        <div className="flex items-end gap-2 rounded-xl border border-border bg-background p-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
            }}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="Ask a question…"
            className="max-h-40 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-muted/70"
            aria-label="Your question"
          />
          {streaming ? (
            <Button type="button" size="icon" variant="secondary" onClick={stop} aria-label="Stop answer">
              <Square className="fill-current" />
            </Button>
          ) : (
            <Button type="submit" size="icon" disabled={!input.trim()} aria-label="Send question">
              <ArrowUp />
            </Button>
          )}
        </div>
        <p className="mt-1.5 px-1 text-[11px] text-muted">Enter to send · Shift + Enter for a new line</p>
      </form>
    </div>
  );
}
