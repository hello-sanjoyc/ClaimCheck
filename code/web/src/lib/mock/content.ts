import type { BillLine, Claim, ClaimDocument, Condition, Flag, Rule, Severity, TariffItem } from "@/api/schema";
import { formatDate, formatINR, lengthOfStay } from "@/lib/utils/format";
import type { Rng } from "./rng";
import { TARIFFS } from "./seed/reference";

export const DIAGNOSES: Record<Condition, Claim["diagnosis"]> = {
  dengue: { name: "Dengue fever", icd10: "A90" },
  gastroenteritis: { name: "Acute gastroenteritis", icd10: "A09" },
  cataract: { name: "Senile nuclear cataract", icd10: "H25.1" },
};

type Anomaly = "price" | "administered" | "documented" | "mismatch" | "duplicate";

interface Draft {
  code: string | null;
  description: string;
  category: BillLine["category"];
  quantity: number;
  unitPrice: number;
  administered: number;
}

type TemplateRow = [code: string, quantity: (stay: number) => number];

const TEMPLATES: Record<Condition, TemplateRow[]> = {
  dengue: [
    ["ROM-301", (s) => Math.min(s, 6)],
    ["TST-201", (s) => Math.min(s, 4)],
    ["TST-202", () => 1],
    ["TST-205", () => 1],
    ["MED-101", (s) => Math.min(s * 2, 10)],
    ["MED-102", (s) => Math.min(s * 3, 14)],
    ["MED-104", (s) => Math.min(s, 5)],
    ["CON-501", () => 2],
    ["CON-504", () => 3],
  ],
  gastroenteritis: [
    ["ROM-301", (s) => Math.min(s, 5)],
    ["TST-201", () => 1],
    ["TST-203", () => 2],
    ["TST-204", () => 1],
    ["MED-102", (s) => Math.min(s * 3, 12)],
    ["MED-103", (s) => Math.min(s * 2, 8)],
    ["MED-105", (s) => Math.min(s * 2, 8)],
    ["CON-501", () => 2],
    ["CON-504", () => 2],
  ],
  cataract: [
    ["ROM-301", () => 1],
    ["PRC-401", () => 1],
    ["CON-502", () => 1],
    ["CON-503", () => 1],
    ["TST-201", () => 1],
    ["TST-206", () => 1],
    ["MED-107", () => 2],
    ["MED-108", () => 2],
    ["CON-501", () => 1],
  ],
};

const UNRELATED: Record<Condition, { code: string; reason: string }> = {
  dengue: { code: "TST-207", reason: "No head injury, seizure or neurological complaint was recorded." },
  gastroenteritis: { code: "TST-208", reason: "No chest pain, limb swelling or clotting concern was recorded." },
  cataract: { code: "TST-202", reason: "No fever or infection was recorded at or after admission." },
};

const UNDOCUMENTED = [
  { code: "PRC-402", quantity: 3, note: "No physiotherapy was advised or carried out during this admission." },
  { code: "PRC-403", quantity: 4, note: "No nebulisation or respiratory support was required." },
  { code: "ROM-302", quantity: 1, note: "Patient stayed in the general ward throughout. No ICU transfer was recorded." },
];

const PROFESSIONAL_FEE = "Professional, nursing and support services";

/** Template prices sit just under the default ceiling, whatever the ceiling is edited to later. */
function draftLine(code: string, quantity: number): Draft {
  const base = TARIFFS.find((t) => t.code === code);
  if (!base) throw new Error(`Unknown tariff code ${code}`);
  return {
    code,
    description: base.description,
    category: base.category,
    quantity,
    unitPrice: Math.round((base.ceiling * 0.92) / 5) * 5,
    administered: quantity,
  };
}

const severityFor = (excess: number): Severity =>
  excess >= 8000 ? "critical" : excess >= 3000 ? "high" : excess >= 1000 ? "medium" : "low";

interface Finding {
  line: Draft;
  type: Flag["type"];
  excess: number;
  source: "bill" | "discharge_summary" | "nursing_chart";
  evidence: string | null;
  explanation: string;
}

export interface ContentInput {
  claim: Pick<Claim, "id" | "condition" | "admissionDate" | "dischargeDate" | "patient">;
  hospitalName: string;
  flagCount: number;
  rules: Rule[];
  tariffs: TariffItem[];
  rng: Rng;
  /** When given, a professional fee line makes the bill add up to exactly this amount. */
  claimedAmount?: number;
  professionalFee?: number;
}

export interface ClaimContent {
  billLines: BillLine[];
  documents: ClaimDocument[];
  flags: Flag[];
  total: number;
}

export function generateClaimContent(input: ContentInput): ClaimContent {
  const { claim, rng, rules, tariffs } = input;
  const stay = lengthOfStay(claim.admissionDate, claim.dischargeDate);
  const lines = TEMPLATES[claim.condition].map(([code, quantity]) => draftLine(code, quantity(stay)));
  const ceilingOf = (line: Draft) => tariffs.find((t) => t.code === line.code)?.ceiling ?? null;

  const used = new Set<Draft>();
  const findings: Finding[] = [];
  const notes: { discharge: string[]; nursing: string[] } = { discharge: [], nursing: [] };

  const free = (predicate: (line: Draft) => boolean) => {
    const candidates = lines.filter((line) => !used.has(line) && predicate(line));
    if (candidates.length === 0) return null;
    const chosen = rng.pick(candidates);
    used.add(chosen);
    return chosen;
  };

  const anomalies = rng
    .shuffle<Anomaly>(["price", "administered", "documented", "mismatch", "duplicate"])
    .slice(0, input.flagCount);

  for (const anomaly of anomalies) {
    if (anomaly === "price") {
      const line = free((l) => l.category !== "room" && ceilingOf(l) !== null);
      if (line) line.unitPrice = Math.round(((ceilingOf(line) ?? line.unitPrice) * (1.15 + rng.next() * 0.3)) / 5) * 5;
    } else if (anomaly === "administered") {
      const line = free((l) => (l.category === "medicine" || l.category === "consumable") && l.quantity >= 2);
      if (!line) continue;
      const extra = rng.int(2, 4);
      line.quantity += extra;
      findings.push({
        line,
        type: "billed_vs_administered",
        excess: extra * line.unitPrice,
        source: "nursing_chart",
        evidence: `MAR: ${line.description} - ${line.administered} given (nurse initials recorded)`,
        explanation: `The bill charges ${line.quantity} units of ${line.description}, but the nursing chart records ${line.administered}. ${extra} units are not accounted for.`,
      });
    } else if (anomaly === "documented") {
      const item = rng.pick(UNDOCUMENTED);
      const line = draftLine(item.code, item.quantity);
      lines.push(line);
      used.add(line);
      const inNursing = item.code === "ROM-302";
      (inNursing ? notes.nursing : notes.discharge).push(item.note);
      findings.push({
        line,
        type: "billed_vs_documented",
        excess: line.quantity * line.unitPrice,
        source: inNursing ? "nursing_chart" : "discharge_summary",
        evidence: item.note,
        explanation: `${line.description} is billed, but the clinical records do not support that it was provided.`,
      });
    } else if (anomaly === "mismatch") {
      const item = UNRELATED[claim.condition];
      const line = draftLine(item.code, 1);
      lines.push(line);
      used.add(line);
      notes.discharge.push(item.reason);
      findings.push({
        line,
        type: "diagnosis_mismatch",
        excess: line.quantity * line.unitPrice,
        source: "discharge_summary",
        evidence: item.reason,
        explanation: `${line.description} does not fit a diagnosis of ${DIAGNOSES[claim.condition].name}. ${item.reason}`,
      });
    } else {
      const original = free((l) => l.category === "test" || l.category === "consumable");
      if (!original) continue;
      const copy = { ...original };
      lines.push(copy);
      used.add(copy);
      findings.push({
        line: copy,
        type: "duplicate",
        excess: copy.quantity * copy.unitPrice,
        source: "bill",
        evidence: null,
        explanation: `${copy.description} appears twice on the bill with the same quantity and rate.`,
      });
    }
  }

  // Price checks run over every line, so edited tariffs and tolerances apply to new uploads.
  const priceRule = rules.find((r) => r.flagType === "price_above_ceiling");
  const tolerance = 1 + (priceRule?.threshold ?? 0) / 100;
  for (const line of lines) {
    const ceiling = ceilingOf(line);
    if (ceiling === null || line.unitPrice <= ceiling * tolerance) continue;
    if (findings.some((f) => f.line === line)) continue;
    findings.push({
      line,
      type: "price_above_ceiling",
      excess: (line.unitPrice - ceiling) * line.quantity,
      source: "bill",
      evidence: null,
      explanation: `${line.description} is billed at ${formatINR(line.unitPrice)} per unit against a ceiling of ${formatINR(ceiling)}.`,
    });
  }

  const subtotal = lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  const fee = input.claimedAmount !== undefined ? input.claimedAmount - subtotal : (input.professionalFee ?? 0);
  if (fee > 0) {
    lines.push({
      code: null,
      description: PROFESSIONAL_FEE,
      category: "procedure",
      quantity: 1,
      unitPrice: fee,
      administered: 1,
    });
  }

  const billLines: BillLine[] = lines.map((line, index) => ({
    id: `${claim.id}-L${index + 1}`,
    claimId: claim.id,
    category: line.category,
    description: line.description,
    quantity: line.quantity,
    unitPrice: line.unitPrice,
    amount: line.quantity * line.unitPrice,
    allowedCeiling: ceilingOf(line),
  }));

  const billRows = billLines.map(
    (l, i) =>
      `#${i + 1} ${l.description} | qty ${l.quantity} | rate ${formatINR(l.unitPrice)} | amount ${formatINR(l.amount)}`,
  );

  const documents = buildDocuments(input, billRows, lines, notes, billLines);
  const documentId = (type: ClaimDocument["type"]) => `${claim.id}-DOC-${type}`;

  const enabled = findings.filter((finding) => {
    const rule = rules.find((r) => r.flagType === finding.type);
    if (!rule?.enabled) return false;
    return rule.thresholdKind === "tolerance_percent" || finding.excess >= rule.threshold;
  });

  const flags: Flag[] = enabled.map((finding, index) => {
    const lineIndex = lines.indexOf(finding.line);
    const evidenceText = finding.evidence ?? (billRows[lineIndex] as string);
    const doc = documents.find((d) => d.id === documentId(finding.source)) as ClaimDocument;
    const page = doc.pages.find((p) => p.text.includes(evidenceText))?.number ?? 1;
    return {
      id: `${claim.id}-F${index + 1}`,
      claimId: claim.id,
      type: finding.type,
      severity: severityFor(finding.excess),
      confidence: Math.round((0.45 + rng.next() * 0.52) * 100) / 100,
      explanation: finding.explanation,
      billLineId: (billLines[lineIndex] as BillLine).id,
      documentId: doc.id,
      page,
      evidenceText,
      excessAmount: finding.excess,
      decision: "pending",
      reviewerNote: null,
      decidedBy: null,
      decidedAt: null,
      reversedOnAppeal: false,
    };
  });

  return { billLines, documents, flags, total: billLines.reduce((sum, l) => sum + l.amount, 0) };
}

const ROWS_PER_PAGE = 8;

function buildDocuments(
  { claim, hospitalName, rng }: ContentInput,
  billRows: string[],
  drafts: Draft[],
  notes: { discharge: string[]; nursing: string[] },
  billLines: BillLine[],
): ClaimDocument[] {
  const diagnosis = DIAGNOSES[claim.condition];
  const header = [
    hospitalName,
    `Claim ${claim.id} | Patient ${claim.patient.maskedName} | ${claim.patient.age} ${claim.patient.sex}`,
    `Admitted ${formatDate(claim.admissionDate)} | Discharged ${formatDate(claim.dischargeDate)}`,
    "",
  ];
  const page = (number: number, body: string[]) => ({ number, text: [...header, ...body].join("\n") });
  const doc = (type: ClaimDocument["type"], title: string, pages: string[][]): ClaimDocument => ({
    id: `${claim.id}-DOC-${type}`,
    claimId: claim.id,
    type,
    title,
    pages: pages.map((body, i) => page(i + 1, body)),
  });

  const billPages: string[][] = [];
  for (let i = 0; i < billRows.length; i += ROWS_PER_PAGE) {
    billPages.push([`Itemised bill, part ${billPages.length + 1}`, "", ...billRows.slice(i, i + ROWS_PER_PAGE)]);
  }
  const total = billLines.reduce((sum, l) => sum + l.amount, 0);
  billPages[billPages.length - 1]?.push("", `Grand total: ${formatINR(total)}`);

  const complaints: Record<Condition, string> = {
    dengue: "High fever, body ache and low platelet count for three days.",
    gastroenteritis: "Loose stools, vomiting and dehydration for two days.",
    cataract: "Gradual, painless blurring of vision in one eye.",
  };
  const course: Record<Condition, string> = {
    dengue: "Managed with IV fluids, antipyretics and daily blood counts. Platelets recovered.",
    gastroenteritis: "Rehydrated with IV fluids and given antiemetics and antibiotics. Tolerating food.",
    cataract: "Phacoemulsification with a foldable lens done under local anaesthesia. No complications.",
  };

  const administered = drafts
    .filter((d) => d.category === "medicine" || d.category === "consumable")
    .filter((d, i, all) => all.findIndex((o) => o.description === d.description) === i)
    .map((d) => `MAR: ${d.description} - ${d.administered} given (nurse initials recorded)`);

  const tests = drafts
    .filter((d) => d.category === "test")
    .filter((d, i, all) => all.findIndex((o) => o.description === d.description) === i)
    .map((d) => `${d.description}: report attached, reviewed by the treating doctor.`);

  return [
    doc("bill", "Final bill", billPages),
    doc("discharge_summary", "Discharge summary", [
      [
        `Final diagnosis: ${diagnosis.name} (ICD-10 ${diagnosis.icd10})`,
        `Presenting complaint: ${complaints[claim.condition]}`,
        `Vitals at admission: pulse ${rng.int(78, 108)}/min, BP ${rng.int(104, 138)}/${rng.int(66, 88)} mmHg.`,
      ],
      [
        "Course in hospital",
        course[claim.condition],
        ...notes.discharge,
        "",
        "Condition at discharge: stable. Review after one week.",
      ],
    ]),
    doc("nursing_chart", "Nursing chart", [
      [
        "Ward notes",
        "Admitted to general ward. Vitals recorded every six hours.",
        ...notes.nursing,
        `Intake and output charted. Temperature on day one: ${(98 + rng.next() * 4).toFixed(1)} F.`,
      ],
      ["Medication administration record", "", ...(administered.length ? administered : ["No entries."])],
    ]),
    doc("lab_report", "Lab report", [["Investigations", "", ...(tests.length ? tests : ["No investigations."])]]),
  ];
}
