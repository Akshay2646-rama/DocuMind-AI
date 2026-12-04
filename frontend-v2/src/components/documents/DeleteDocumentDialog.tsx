import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDeleteDocument } from "@/hooks/useDocuments";
import type { DocumentSummary } from "@/types/api";

interface Props {
  document: DocumentSummary | null;
  onClose: () => void;
}

/** "Are you sure?" before calling DELETE /documents/{id}. */
export function DeleteDocumentDialog({ document, onClose }: Props) {
  const remove = useDeleteDocument();

  return (
    <Dialog open={Boolean(document)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this document?</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{document?.filename}</span> will be removed with its
            search index and all quizzes made from it. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={remove.isPending}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={remove.isPending}
            onClick={() => document && remove.mutate(document.document_id, { onSuccess: onClose })}
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
