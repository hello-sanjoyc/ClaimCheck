import type { AxiosRequestConfig } from "axios";
import { z } from "zod";
import {
  appealViewSchema,
  auditListSchema,
  claimDetailSchema,
  claimListSchema,
  claimSummarySchema,
  dashboardSchema,
  flagSchema,
  hospitalDetailSchema,
  hospitalWithMetricsSchema,
  reportSchema,
  ruleSchema,
  sessionSchema,
  tariffItemSchema,
  userSchema,
} from "@/lib/schemas";
import { apiClient } from "./client";
import type {
  ClaimListParams,
  CreateClaimBody,
  FlagDecisionBody,
  ProfileBody,
  ResolveAppealBody,
  Role,
  RulePatch,
  TariffBody,
  UserPatch,
} from "./schema";

const id = (value: string) => encodeURIComponent(value);

export const paths = {
  login: "/auth/login",
  me: "/me",
  users: "/users",
  user: (userId: string) => `/users/${id(userId)}`,
  dashboard: "/dashboard",
  claims: "/claims",
  claim: (claimId: string) => `/claims/${id(claimId)}`,
  claimAdvance: (claimId: string) => `/claims/${id(claimId)}/advance`,
  claimSubmit: (claimId: string) => `/claims/${id(claimId)}/submit`,
  flag: (claimId: string, flagId: string) => `/claims/${id(claimId)}/flags/${id(flagId)}`,
  hospitals: "/hospitals",
  hospital: (hospitalId: string) => `/hospitals/${id(hospitalId)}`,
  rules: "/rules",
  rule: (ruleId: string) => `/rules/${id(ruleId)}`,
  tariffs: "/tariffs",
  tariff: (tariffId: string) => `/tariffs/${id(tariffId)}`,
  appeals: "/appeals",
  appealResolve: (appealId: string) => `/appeals/${id(appealId)}/resolve`,
  reports: "/reports",
  audit: "/audit",
} as const;

async function request<T>(schema: z.ZodType<T>, config: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.request<unknown>(config);
  return schema.parse(response.data);
}

const get = <T>(schema: z.ZodType<T>, url: string, params?: object, signal?: AbortSignal) =>
  request(schema, { method: "get", url, params, signal });

export interface AuditParams {
  actorId?: string;
  action?: string;
  search?: string;
  from?: string;
  to?: string;
  page?: number;
}

export const api = {
  login: (role: Role) => request(sessionSchema, { method: "post", url: paths.login, data: { role } }),
  updateProfile: (data: ProfileBody) => request(userSchema, { method: "patch", url: paths.me, data }),
  users: () => get(z.array(userSchema), paths.users),
  updateUser: (userId: string, data: UserPatch) =>
    request(userSchema, { method: "patch", url: paths.user(userId), data }),

  dashboard: () => get(dashboardSchema, paths.dashboard),

  claims: (params: Partial<ClaimListParams>, signal?: AbortSignal) =>
    get(claimListSchema, paths.claims, params, signal),
  claim: (claimId: string) => get(claimDetailSchema, paths.claim(claimId)),
  createClaim: (data: CreateClaimBody) => request(claimSummarySchema, { method: "post", url: paths.claims, data }),
  advanceClaim: (claimId: string) =>
    request(claimSummarySchema, { method: "post", url: paths.claimAdvance(claimId) }),
  decideFlag: (claimId: string, flagId: string, data: FlagDecisionBody) =>
    request(flagSchema, { method: "patch", url: paths.flag(claimId, flagId), data }),
  submitClaim: (claimId: string, reviewSeconds: number) =>
    request(claimDetailSchema, { method: "post", url: paths.claimSubmit(claimId), data: { reviewSeconds } }),

  hospitals: () => get(z.array(hospitalWithMetricsSchema), paths.hospitals),
  hospital: (hospitalId: string) => get(hospitalDetailSchema, paths.hospital(hospitalId)),

  rules: () => get(z.array(ruleSchema), paths.rules),
  updateRule: (ruleId: string, data: RulePatch) =>
    request(ruleSchema, { method: "patch", url: paths.rule(ruleId), data }),
  tariffs: () => get(z.array(tariffItemSchema), paths.tariffs),
  createTariff: (data: TariffBody) => request(tariffItemSchema, { method: "post", url: paths.tariffs, data }),
  updateTariff: (tariffId: string, data: TariffBody) =>
    request(tariffItemSchema, { method: "patch", url: paths.tariff(tariffId), data }),
  deleteTariff: (tariffId: string) =>
    request(tariffItemSchema, { method: "delete", url: paths.tariff(tariffId) }),

  appeals: () => get(z.array(appealViewSchema), paths.appeals),
  resolveAppeal: (appealId: string, data: ResolveAppealBody) =>
    request(appealViewSchema, { method: "post", url: paths.appealResolve(appealId), data }),

  reports: () => get(reportSchema, paths.reports),
  audit: (params: AuditParams) => get(auditListSchema, paths.audit, params),
};
