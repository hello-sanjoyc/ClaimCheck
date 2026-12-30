import type { Hospital, Rule, TariffItem, User } from "@/api/schema";

export const HOSPITALS: Hospital[] = [
  { id: "hsp-1", name: "Sample Valley Hospital", city: "Demopur", tier: "1", network: "in_network", beds: 320 },
  { id: "hsp-2", name: "Demo Lakeside Medical Centre", city: "Testnagar", tier: "2", network: "in_network", beds: 180 },
  { id: "hsp-3", name: "Placeholder General Hospital", city: "Mockabad", tier: "2", network: "in_network", beds: 210 },
  { id: "hsp-4", name: "Mockingbird Care Institute", city: "Fictown", tier: "1", network: "in_network", beds: 450 },
  { id: "hsp-5", name: "Fictoria Multispeciality Hospital", city: "Demopur", tier: "3", network: "out_of_network", beds: 75 },
  { id: "hsp-6", name: "Testbridge Nursing Home", city: "Testnagar", tier: "3", network: "in_network", beds: 40 },
  { id: "hsp-7", name: "Imaginary Hills Clinic", city: "Mockabad", tier: "3", network: "out_of_network", beds: 30 },
  { id: "hsp-8", name: "Exampleton City Hospital", city: "Fictown", tier: "2", network: "in_network", beds: 160 },
];

export const USERS: User[] = [
  { id: "usr-1", name: "Dr. Asha Example", email: "asha.example@claimcheck.example", role: "reviewer", active: true },
  { id: "usr-2", name: "Dr. Vikram Sample", email: "vikram.sample@claimcheck.example", role: "reviewer", active: true },
  { id: "usr-3", name: "Dr. Meera Testwell", email: "meera.testwell@claimcheck.example", role: "reviewer", active: true },
  { id: "usr-4", name: "Farah Mockson", email: "farah.mockson@claimcheck.example", role: "audit_lead", active: true },
  { id: "usr-5", name: "Rohan Placeholder", email: "rohan.placeholder@claimcheck.example", role: "admin", active: true },
  { id: "usr-6", name: "Dr. Kiran Dummy", email: "kiran.dummy@claimcheck.example", role: "reviewer", active: false },
];

export const RULES: Rule[] = [
  {
    id: "rule-1",
    name: "Price above ceiling",
    description: "Flags a bill line whose unit price is above the tariff ceiling by more than the tolerance.",
    flagType: "price_above_ceiling",
    enabled: true,
    thresholdKind: "tolerance_percent",
    threshold: 5,
  },
  {
    id: "rule-2",
    name: "Billed vs administered",
    description: "Compares medicine and consumable quantities on the bill with the nursing chart.",
    flagType: "billed_vs_administered",
    enabled: true,
    thresholdKind: "min_excess_inr",
    threshold: 50,
  },
  {
    id: "rule-3",
    name: "Billed vs documented care",
    description: "Flags services on the bill that the clinical records do not support.",
    flagType: "billed_vs_documented",
    enabled: true,
    thresholdKind: "min_excess_inr",
    threshold: 100,
  },
  {
    id: "rule-4",
    name: "Diagnosis mismatch",
    description: "Flags tests and drugs that do not fit the recorded diagnosis.",
    flagType: "diagnosis_mismatch",
    enabled: true,
    thresholdKind: "min_excess_inr",
    threshold: 100,
  },
  {
    id: "rule-5",
    name: "Duplicate line",
    description: "Flags the same item billed more than once.",
    flagType: "duplicate",
    enabled: true,
    thresholdKind: "min_excess_inr",
    threshold: 0,
  },
];

type TariffRow = [code: string, category: TariffItem["category"], description: string, ceiling: number];

const TARIFF_ROWS: TariffRow[] = [
  ["MED-101", "medicine", "Paracetamol IV 1 g", 450],
  ["MED-102", "medicine", "Ringer lactate 500 ml", 120],
  ["MED-103", "medicine", "Ondansetron 4 mg injection", 60],
  ["MED-104", "medicine", "Pantoprazole 40 mg injection", 110],
  ["MED-105", "medicine", "Ceftriaxone 1 g injection", 180],
  ["MED-107", "medicine", "Moxifloxacin eye drops", 220],
  ["MED-108", "medicine", "Prednisolone eye drops", 180],
  ["TST-201", "test", "Complete blood count", 350],
  ["TST-202", "test", "Dengue NS1 antigen and IgM", 1200],
  ["TST-203", "test", "Serum electrolytes", 600],
  ["TST-204", "test", "Stool routine examination", 300],
  ["TST-205", "test", "Liver function test", 900],
  ["TST-206", "test", "A-scan biometry", 1500],
  ["TST-207", "test", "CT scan of brain", 3500],
  ["TST-208", "test", "D-dimer", 1400],
  ["ROM-301", "room", "General ward, per day", 3000],
  ["ROM-302", "room", "ICU, per day", 9000],
  ["PRC-401", "procedure", "Phacoemulsification surgery", 24000],
  ["PRC-402", "procedure", "Physiotherapy session", 800],
  ["PRC-403", "procedure", "Nebulisation", 250],
  ["CON-501", "consumable", "IV cannula set", 150],
  ["CON-502", "consumable", "Foldable intraocular lens", 9500],
  ["CON-503", "consumable", "Ophthalmic surgical kit", 3500],
  ["CON-504", "consumable", "Infusion set", 200],
];

export const TARIFFS: TariffItem[] = TARIFF_ROWS.map(([code, category, description, ceiling], index) => ({
  id: `tar-${index + 1}`,
  code,
  category,
  description,
  ceiling,
}));
