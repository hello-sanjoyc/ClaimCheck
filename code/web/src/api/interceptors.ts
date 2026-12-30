import { AxiosError, type AxiosInstance } from "axios";
import { getSession, setSession } from "@/lib/utils/session";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof AxiosError) {
    const body = (error.response?.data ?? {}) as { message?: string; fieldErrors?: Record<string, string> };
    return new ApiError(error.response?.status ?? 0, body.message ?? error.message, body.fieldErrors);
  }
  return new ApiError(0, error instanceof Error ? error.message : "Something went wrong");
}

export function attachInterceptors(client: AxiosInstance): void {
  client.interceptors.request.use((config) => {
    const session = getSession();
    if (session) config.headers.set("Authorization", `Bearer ${session.token}`);
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      const apiError = toApiError(error);
      if (apiError.status === 401) setSession(null);
      return Promise.reject(apiError);
    },
  );
}
