import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "@/app/App";
import { AuthProvider } from "@/app/AuthContext";
import { api } from "@/api/endpoints";
import type { Role } from "@/api/schema";
import { ToastProvider } from "@/components/ui/Toast";
import { setForcingErrors } from "@/lib/mock/settings";
import { freshStore, signInAs } from "@/test/helpers";
import { ClaimReviewScreen } from "../ClaimReviewScreen";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }), usePathname: () => "/claims/x" }));

async function open(role: Role = "reviewer") {
  await signInAs(role);
  const list = await api.claims({ status: "needs_review", pageSize: 100 });
  const claim = list.items.find((c) => c.flagCount >= 2)!;
  const detail = await api.claim(claim.id);
  render(
    <QueryClientProvider client={createQueryClient()}>
      <AuthProvider>
        <ToastProvider>
          <ClaimReviewScreen claimId={claim.id} />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>,
  );
  await screen.findByRole("heading", { name: claim.id });
  return { user: userEvent.setup(), detail };
}

const flagList = () => within(screen.getByRole("list", { name: "Flags" })).getAllByRole("button");

beforeEach(() => {
  freshStore();
  setForcingErrors(false);
});

describe("claim review", () => {
  it("moves between flags with J and K and highlights the evidence", async () => {
    const { user, detail } = await open();
    expect(flagList()[0]).toHaveAttribute("aria-current", "true");
    expect(document.querySelector("mark")).toHaveTextContent(detail.flags[0]!.evidenceText);

    await user.keyboard("j");
    expect(flagList()[1]).toHaveAttribute("aria-current", "true");
    expect(document.querySelector("mark")).toHaveTextContent(detail.flags[1]!.evidenceText);

    await user.keyboard("k");
    expect(flagList()[0]).toHaveAttribute("aria-current", "true");
  });

  it("requires a reason to dismiss and ignores shortcuts while typing", async () => {
    const { user } = await open();
    await user.keyboard("d");
    const reason = screen.getByLabelText("Reason for dismissing (required)");
    expect(reason).toHaveFocus();
    expect(reason).toHaveValue("");

    await user.click(screen.getByRole("button", { name: "Confirm dismiss" }));
    expect(screen.getByText("Give a reason of at least 5 characters to dismiss a flag")).toBeInTheDocument();

    await user.type(reason, "junk and duplicate entry");
    expect(flagList()[0]).toHaveAttribute("aria-current", "true");

    await user.click(screen.getByRole("button", { name: "Confirm dismiss" }));
    await waitFor(() => expect(flagList()[0]).toHaveTextContent("Dismissed"));
  });

  it("enables submit only once every flag is decided, then locks the claim", async () => {
    const { user, detail } = await open();
    const submit = screen.getByRole("button", { name: "Submit review" });
    expect(submit).toBeDisabled();

    for (let i = 0; i < detail.flags.length; i++) await user.keyboard("uj");
    await waitFor(() => expect(submit).toBeEnabled());

    await user.click(submit);
    await user.click(screen.getByRole("button", { name: "Confirm and submit" }));
    expect(await screen.findByText(/decisions are locked/)).toBeInTheDocument();
    expect((await api.claim(detail.claim.id)).claim.status).toBe("approved_with_deduction");
  });

  it("rolls an optimistic decision back when the write fails", async () => {
    const { user } = await open();
    setForcingErrors(true);
    await user.keyboard("u");
    expect(await screen.findByText(/Decision not saved/)).toBeInTheDocument();
    await waitFor(() => expect(flagList()[0]).toHaveTextContent("Undecided"));
  });

  it("is read only for admins", async () => {
    await open("admin");
    expect(screen.getByText(/cannot decide flags/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Submit review" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Uphold/ })).not.toBeInTheDocument();
  });
});
