import type {
  AppealOutcome,
  AuditAction,
  BillLineCategory,
  ClaimStatus,
  Condition,
  DocumentType,
  FlagDecision,
  FlagType,
  Role,
  Severity,
} from "@/api/schema";

export const ROLE_LABELS: Record<Role, string> = {
  reviewer: "Reviewer",
  audit_lead: "Audit lead",
  admin: "Admin",
};

export const STATUS_LABELS: Record<ClaimStatus, string> = {
  uploaded: "Uploaded",
  processing: "Processing",
  needs_review: "Needs review",
  approved: "Approved",
  approved_with_deduction: "Approved with deduction",
  query_raised: "Query raised",
  appealed: "Appealed",
  closed: "Closed",
};

export const FLAG_TYPE_LABELS: Record<FlagType, string> = {
  diagnosis_mismatch: "Diagnosis mismatch",
  billed_vs_administered: "Billed vs administered",
  billed_vs_documented: "Billed vs documented care",
  price_above_ceiling: "Price above ceiling",
  duplicate: "Duplicate",
};

export const SEVERITY_LABELS: Record<Severity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const DECISION_LABELS: Record<FlagDecision, string> = {
  pending: "Undecided",
  upheld: "Upheld",
  dismissed: "Dismissed",
  query_raised: "Hospital asked",
};

export const CONDITION_LABELS: Record<Condition, string> = {
  dengue: "Dengue",
  gastroenteritis: "Gastroenteritis",
  cataract: "Cataract",
};

export const CATEGORY_LABELS: Record<BillLineCategory, string> = {
  medicine: "Medicine",
  test: "Test",
  room: "Room",
  procedure: "Procedure",
  consumable: "Consumable",
};

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
  bill: "Bill",
  discharge_summary: "Discharge summary",
  nursing_chart: "Nursing chart",
  lab_report: "Lab report",
};

export const APPEAL_LABELS: Record<AppealOutcome, string> = {
  pending: "Awaiting response",
  maintained: "Deduction maintained",
  reversed: "Deduction reversed",
};

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  signed_in: "Signed in",
  claim_uploaded: "Claim uploaded",
  claim_checked: "Checks run",
  flag_decided: "Flag decided",
  claim_submitted: "Claim submitted",
  appeal_resolved: "Appeal resolved",
  rule_changed: "Rule changed",
  tariff_changed: "Tariff changed",
  user_changed: "User changed",
};
