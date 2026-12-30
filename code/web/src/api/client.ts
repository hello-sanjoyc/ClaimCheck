import axios from "axios";
import { mockAdapter } from "@/lib/mock/adapter";
import { attachInterceptors } from "./interceptors";

export const apiClient = axios.create({
  baseURL: "/api",
  timeout: 15_000,
  // Remove this line to talk to a real backend. See README.
  adapter: mockAdapter,
});

attachInterceptors(apiClient);
