import { http } from "./http";
import type { AnalyticsResponse } from "@/types/api";

export const analyticsService = {
  async get(): Promise<AnalyticsResponse> {
    const { data } = await http.get<AnalyticsResponse>("/analytics");
    return data;
  },
};
