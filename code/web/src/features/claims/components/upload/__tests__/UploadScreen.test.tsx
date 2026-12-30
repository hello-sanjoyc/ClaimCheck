import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { createQueryClient } from "@/app/App";
import { api } from "@/api/endpoints";
import { ToastProvider } from "@/components/ui/Toast";
import { freshStore, signInAs } from "@/test/helpers";
import { UploadScreen } from "../UploadScreen";

beforeEach(async () => {
  freshStore();
  await signInAs("reviewer");
});

const setup = () => {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <UploadScreen />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
};

describe("upload claim", () => {
  it("shows validation errors and sends nothing", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Upload and check" }));
    expect(screen.getByText("Attach at least one file")).toBeInTheDocument();
    expect(screen.getByText("Enter the patient's name")).toBeInTheDocument();
    expect(screen.getByLabelText("Hospital")).toHaveAccessibleDescription("Choose a hospital");
    expect((await api.claims({})).total).toBe(60);
  });

  it("runs the pipeline to a reviewable claim", async () => {
    const user = setup();
    await screen.findByRole("option", { name: "Sample Valley Hospital" });
    await user.upload(document.querySelector("input[type=file]") as HTMLInputElement, [
      new File(["x"], "bill.pdf", { type: "application/pdf" }),
    ]);
    await user.type(screen.getByLabelText("Patient name"), "Quartz Demoson");
    await user.type(screen.getByLabelText("Policy number"), "424242");
    await user.type(screen.getByLabelText("Age"), "34");
    await user.selectOptions(screen.getByLabelText("Hospital"), "hsp-1");
    fireEvent.change(screen.getByLabelText("Admission date"), { target: { value: "2026-03-10" } });
    fireEvent.change(screen.getByLabelText("Discharge date"), { target: { value: "2026-03-14" } });
    await user.type(screen.getByLabelText("Claimed amount (₹)"), "90000");
    await user.click(screen.getByRole("button", { name: "Upload and check" }));

    const link = await screen.findByRole("link", { name: "Open claim review" });
    expect(link).toHaveAttribute("href", "/claims/CLM-2061");
    await waitFor(async () => expect((await api.claim("CLM-2061")).claim.status).toBe("needs_review"));
  });
});
