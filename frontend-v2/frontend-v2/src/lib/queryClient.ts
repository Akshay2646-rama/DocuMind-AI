import { QueryClient } from "@tanstack/react-query";
import type { ApiError } from "./errors";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Do not retry 4xx errors (like 404); retry network/5xx once.
      retry: (count, error) => {
        const status = (error as ApiError).status;
        if (status && status < 500) return false;
        return count < 1;
      },
    },
  },
});
