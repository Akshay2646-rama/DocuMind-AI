import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { documentService } from "@/services/documentService";
import type { ApiError } from "@/lib/errors";

/** Query keys in one place, so invalidation never uses a typo. */
export const documentKeys = {
  all: ["documents"] as const,
  detail: (id: string) => ["documents", id] as const,
};

export function useDocuments() {
  return useQuery({ queryKey: documentKeys.all, queryFn: documentService.list });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (documentId: string) => documentService.remove(documentId),
    onSuccess: () => {
      toast.success("Document deleted");
      // Refetch the list, and analytics (its quizzes are gone too).
      queryClient.invalidateQueries({ queryKey: documentKeys.all });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
    onError: (error: ApiError) => toast.error("Could not delete", { description: error.message }),
  });
}
