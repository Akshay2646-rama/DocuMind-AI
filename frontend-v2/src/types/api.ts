// These types copy the exact JSON shapes returned by the FastAPI backend.
// If the backend changes a field, change it here and TypeScript shows every place that breaks.

export interface User {
  id: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Credentials {
  email: string;
  password: string;
}

/** FastAPI error body: a string, or a list of field errors for 422. */
export interface ApiErrorBody {
  detail?: string | { loc: (string | number)[]; msg: string; type: string }[];
}
