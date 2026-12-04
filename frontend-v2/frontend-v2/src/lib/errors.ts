import axios from "axios";
import type { ApiErrorBody } from "@/types/api";

/** One error type the whole UI understands, whatever went wrong. */
export class ApiError extends Error {
  status: number | null;

  constructor(message: string, status: number | null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const FALLBACK: Record<number, string> = {
  400: "That request was not valid.",
  401: "Your session has ended. Please log in again.",
  403: "You do not have access to this.",
  404: "We could not find that. It may have been deleted.",
  422: "Some fields are not valid.",
  500: "The server had a problem. Please try again.",
};

/** Turns an Axios error into an ApiError with a friendly message. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (axios.isAxiosError<ApiErrorBody>(error)) {
    // No response at all: backend not running, or no internet.
    if (!error.response) {
      return new ApiError("Cannot reach the server. Is the backend running?", null);
    }

    const { status, data } = error.response;
    const detail = data?.detail;

    if (typeof detail === "string") return new ApiError(detail, status);

    // 422 from FastAPI: show the first field problem, e.g. "password: too short".
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0];
      const field = first.loc[first.loc.length - 1];
      return new ApiError(`${field}: ${first.msg}`, status);
    }

    return new ApiError(FALLBACK[status] ?? "Something went wrong.", status);
  }

  return new ApiError("Something went wrong.", null);
}
