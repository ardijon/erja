import { describe, expect, it, vi } from "vitest";

vi.mock("./env", () => ({
  env: { SESSION_SECRET: "test-secret-for-report-token-tests-0123456789" },
}));

import { makeReportToken, reportPath, verifyReportToken } from "./report-token";

describe("report token", () => {
  it("accepts its own token and rejects others", () => {
    const token = makeReportToken("lead-1");
    expect(verifyReportToken("lead-1", token)).toBe(true);
    expect(verifyReportToken("lead-2", token)).toBe(false);
    expect(verifyReportToken("lead-1", "wrong")).toBe(false);
    expect(verifyReportToken("lead-1", null)).toBe(false);
    expect(verifyReportToken("lead-1", undefined)).toBe(false);
  });

  it("builds a report path carrying the token", () => {
    expect(reportPath("lead-1")).toBe(`/report/lead-1?token=${makeReportToken("lead-1")}`);
  });
});
