import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosResponse } from "axios";
import { HttpError } from "./errors";
import { adminRoutes } from "./handlers/admin";
import { analyticsRoutes } from "./handlers/analytics";
import { claimRoutes } from "./handlers/claims";
import { dispatch } from "./router";
import { isForcingErrors, mockDelayMs } from "./settings";
import { getStore } from "./store";

const routes = [...claimRoutes, ...analyticsRoutes, ...adminRoutes];

const readBody = (data: unknown): unknown => (typeof data === "string" ? JSON.parse(data) : data);

function userFrom(headers: AxiosHeaders) {
  const id = String(headers.get("Authorization") ?? "").replace("Bearer mock-", "");
  return getStore().users.find((u) => u.id === id && u.active) ?? null;
}

export const mockAdapter: AxiosAdapter = async (config) => {
  const delay = mockDelayMs();
  if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));

  let status: number;
  let data: unknown;
  try {
    const url = config.url ?? "";
    if (isForcingErrors() && !url.startsWith("/auth")) throw new HttpError(500, "Forced mock error");
    const result = dispatch(routes, {
      method: config.method ?? "get",
      url,
      query: (config.params ?? {}) as Record<string, unknown>,
      body: readBody(config.data),
      user: userFrom(config.headers),
    });
    status = result.status;
    // A copy, so that callers can never mutate the store by reference.
    data = JSON.parse(JSON.stringify(result.data));
  } catch (error) {
    if (!(error instanceof HttpError)) console.error(error);
    status = error instanceof HttpError ? error.status : 500;
    data = {
      message: error instanceof HttpError ? error.message : "Unexpected mock server error",
      fieldErrors: error instanceof HttpError ? error.fieldErrors : undefined,
    };
  }

  const response: AxiosResponse = { data, status, statusText: String(status), headers: {}, config, request: {} };
  if (config.validateStatus && !config.validateStatus(status)) {
    throw new AxiosError(
      `Request failed with status code ${status}`,
      status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      response.request,
      response,
    );
  }
  return response;
};
