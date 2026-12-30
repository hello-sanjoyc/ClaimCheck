"use client";

import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROLE_LABELS } from "@/lib/utils/labels";
import { ProfileCard } from "./ProfileCard";
import { UsersCard } from "./UsersCard";

const ROLE_SUMMARIES = {
  reviewer: "Uploads claims, decides flags and submits reviews.",
  audit_lead: "Everything a reviewer does, plus resolving appeals, reports and the audit log.",
  admin: "Manages rules, tariffs and users, and reads reports and the audit log. Cannot decide claims.",
} as const;

export function SettingsScreen() {
  return (
    <>
      <PageHeader title="Users and settings" />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <ProfileCard />
          <Card title="Roles">
            <dl className="space-y-2 text-sm">
              {(["reviewer", "audit_lead", "admin"] as const).map((role) => (
                <div key={role}>
                  <dt className="font-semibold text-navy">{ROLE_LABELS[role]}</dt>
                  <dd className="text-muted">{ROLE_SUMMARIES[role]}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
        <UsersCard />
      </div>
    </>
  );
}
