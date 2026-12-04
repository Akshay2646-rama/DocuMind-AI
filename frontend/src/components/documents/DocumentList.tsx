import { Link } from "react-router-dom";
import { BookOpenCheck, FileText, MoreHorizontal, Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDate, timeAgo } from "@/lib/format";
import type { DocumentSummary } from "@/types/api";

interface Props {
  documents: DocumentSummary[];
  onDelete: (doc: DocumentSummary) => void;
}

/** Table on desktop, cards on phones. Every document in the list is processed, so it is "Ready". */
export function DocumentList({ documents, onDelete }: Props) {
  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-lg border border-border md:block">
        <table className="w-full text-left">
          <thead className="border-b border-border bg-surface text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="w-[45%] px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Pages</th>
              <th className="px-4 py-3 font-medium">Chunks</th>
              <th className="px-4 py-3 font-medium">Uploaded</th>
              <th className="w-px px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {documents.map((doc) => (
              <tr key={doc.document_id} className="group bg-background transition-colors hover:bg-surface">
                <td className="max-w-0 px-4 py-3">
                  <Link to={`/app/workspace/${doc.document_id}`} className="flex items-center gap-3">
                    <FileIcon />
                    <span className="truncate font-medium group-hover:text-accent">{doc.filename}</span>
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Badge variant="success">Ready</Badge>
                </td>
                <td className="px-4 py-3 tabular-nums text-muted">{doc.page_count}</td>
                <td className="px-4 py-3 tabular-nums text-muted">{doc.chunk_count}</td>
                <td className="px-4 py-3 text-muted" title={formatDate(doc.created_at)}>
                  {timeAgo(doc.created_at)}
                </td>
                <td className="px-4 py-3">
                  <RowActions doc={doc} onDelete={onDelete} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="flex flex-col gap-2 md:hidden">
        {documents.map((doc) => (
          <li key={doc.document_id} className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3">
            <FileIcon />
            <Link to={`/app/workspace/${doc.document_id}`} className="min-w-0 flex-1">
              <p className="truncate font-medium">{doc.filename}</p>
              <p className="text-xs text-muted">
                {doc.page_count} pages · {timeAgo(doc.created_at)}
              </p>
            </Link>
            <RowActions doc={doc} onDelete={onDelete} />
          </li>
        ))}
      </ul>
    </>
  );
}

function FileIcon() {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-danger/10 text-danger">
      <FileText className="size-4" />
    </span>
  );
}

function RowActions({ doc, onDelete }: { doc: DocumentSummary; onDelete: (doc: DocumentSummary) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Actions for ${doc.filename}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to={`/app/workspace/${doc.document_id}`}>
            <Sparkles /> Open in AI Workspace
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={`/app/quiz?document=${doc.document_id}`}>
            <BookOpenCheck /> Take a quiz
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={() => onDelete(doc)}>
          <Trash2 /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
