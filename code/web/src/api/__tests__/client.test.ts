import { beforeEach, describe, expect, it } from "vitest";
import { setForcingErrors } from "@/lib/mock/settings";
import { setSession } from "@/lib/utils/session";
import { freshStore, signInAs } from "@/test/helpers";
import { apiClient } from "../client";
import { api } from "../endpoints";

beforeEach(() => {
  freshStore();
  setForcingErrors(false);
});

describe("mock API client", () => {
  it("returns 200 with data that passes the response schema", async () => {
    await signInAs("reviewer");
    const response = await apiClient.get("/claims");
    expect(response.status).toBe(200);
    const list = await api.claims({});
    expect(list.total).toBe(60);
    expect(list.items).toHaveLength(10);
  });

  it("returns 401 without a session and clears a stale one", async () => {
    await expect(api.claims({})).rejects.toMatchObject({ status: 401 });
    setSession({ token: "mock-nobody", user: { id: "nobody", name: "X", email: "x@claimcheck.example", role: "admin", active: true } });
    await expect(api.claims({})).rejects.toMatchObject({ status: 401 });
    expect(window.sessionStorage.length).toBe(0);
  });

  it("returns 404 for unknown records", async () => {
    await signInAs("reviewer");
    await expect(api.claim("CLM-0000")).rejects.toMatchObject({ status: 404 });
    await expect(api.hospital("hsp-99")).rejects.toMatchObject({ status: 404 });
  });

  it("returns 422 with field errors for invalid input", async () => {
    await signInAs("reviewer");
    const claim = (await api.claims({ status: "needs_review" })).items[0]!;
    const detail = await api.claim(claim.id);
    await expect(
      api.decideFlag(claim.id, detail.flags[0]!.id, { decision: "dismissed" }),
    ).rejects.toMatchObject({ status: 422, fieldErrors: { note: expect.any(String) } });
  });

  it("returns 403 when the role is not allowed", async () => {
    await signInAs("reviewer");
    await expect(api.updateRule("rule-1", { enabled: false })).rejects.toMatchObject({ status: 403 });
    await expect(api.reports()).rejects.toMatchObject({ status: 403 });
  });

  it("fails every data request when errors are forced, but still signs in", async () => {
    setForcingErrors(true);
    await signInAs("admin");
    await expect(api.dashboard()).rejects.toMatchObject({ status: 500, message: "Forced mock error" });
  });

  it("does not let callers mutate the store through a response", async () => {
    await signInAs("reviewer");
    const first = await api.hospitals();
    first[0]!.name = "Changed";
    expect((await api.hospitals())[0]!.name).toBe("Sample Valley Hospital");
  });
});
