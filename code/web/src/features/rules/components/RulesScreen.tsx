"use client";

import { PageHeader } from "@/components/ui/PageHeader";
import { RulesList } from "./RulesList";
import { TariffTable } from "./TariffTable";

export function RulesScreen() {
  return (
    <>
      <PageHeader title="Rules and tariffs" description="Changes apply to claims checked from now on." />
      <div className="space-y-4">
        <RulesList />
        <TariffTable />
      </div>
    </>
  );
}
