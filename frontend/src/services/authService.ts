import { http } from "./http";
import type { AuthResponse, Credentials, User } from "@/types/api";

// Thin functions, one per backend route. Pages never call Axios directly.
export const authService = {
  async register(credentials: Credentials): Promise<AuthResponse> {
    const { data } = await http.post<AuthResponse>("/auth/register", credentials);
    return data;
  },

  async login(credentials: Credentials): Promise<AuthResponse> {
    const { data } = await http.post<AuthResponse>("/auth/login", credentials);
    return data;
  },

  async me(): Promise<User> {
    const { data } = await http.get<User>("/auth/me");
    return data;
  },
};
