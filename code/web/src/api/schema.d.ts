import type { z } from "zod";
import type * as s from "@/lib/schemas";

export type Role = z.infer<typeof s.roleSchema>;
export type User = z.infer<typeof s.userSchema>;
export type Session = z.infer<typeof s.sessionSchema>;
export type ProfileBody = z.infer<typeof s.profileBodySchema>;
export type UserPatch = z.infer<typeof s.userPatchSchema>;

export type Condition = z.infer<typeof s.conditionSchema>;
export type Sex = z.infer<typeof s.sexSchema>;
export type BillLineCategory = z.infer<typeof s.billLineCategorySchema>;
export type FlagType = z.infer<typeof s.flagTypeSchema>;

export type Hospital = z.infer<typeof s.hospitalSchema>;
export type HospitalMetrics = z.infer<typeof s.hospitalMetricsSchema>;
export type HospitalWithMetrics = z.infer<typeof s.hospitalWithMetricsSchema>;
export type HospitalDetail = z.infer<typeof s.hospitalDetailSchema>;

export type BillLine = z.infer<typeof s.billLineSchema>;
export type DocumentType = z.infer<typeof s.documentTypeSchema>;
export type ClaimDocument = z.infer<typeof s.claimDocumentSchema>;

export type Severity = z.infer<typeof s.severitySchema>;
export type FlagDecision = z.infer<typeof s.flagDecisionSchema>;
export type Flag = z.infer<typeof s.flagSchema>;
export type FlagDecisionBody = z.infer<typeof s.flagDecisionBodySchema>;

export type ClaimStatus = z.infer<typeof s.claimStatusSchema>;
export type PipelineStage = z.infer<typeof s.pipelineStageSchema>;
export type Claim = z.infer<typeof s.claimSchema>;
export type ClaimTotals = z.infer<typeof s.claimTotalsSchema>;
export type ClaimSummary = z.infer<typeof s.claimSummarySchema>;
export type ClaimDetail = z.infer<typeof s.claimDetailSchema>;
export type ClaimList = z.infer<typeof s.claimListSchema>;
export type ClaimListParams = z.infer<typeof s.claimListParamsSchema>;
export type ClaimSort = z.infer<typeof s.claimSortSchema>;
export type RiskBand = z.infer<typeof s.riskBandSchema>;
export type ClaimForm = z.infer<typeof s.claimFormSchema>;
export type CreateClaimBody = z.infer<typeof s.createClaimBodySchema>;

export type Rule = z.infer<typeof s.ruleSchema>;
export type RulePatch = z.infer<typeof s.rulePatchSchema>;
export type TariffItem = z.infer<typeof s.tariffItemSchema>;
export type TariffBody = z.infer<typeof s.tariffBodySchema>;

export type AppealOutcome = z.infer<typeof s.appealOutcomeSchema>;
export type Appeal = z.infer<typeof s.appealSchema>;
export type AppealView = z.infer<typeof s.appealViewSchema>;
export type ResolveAppealBody = z.infer<typeof s.resolveAppealBodySchema>;

export type AuditAction = z.infer<typeof s.auditActionSchema>;
export type AuditEvent = z.infer<typeof s.auditEventSchema>;
export type AuditList = z.infer<typeof s.auditListSchema>;

export type Dashboard = z.infer<typeof s.dashboardSchema>;
export type Report = z.infer<typeof s.reportSchema>;
