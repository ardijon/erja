import { describe, expect, it } from "vitest";
import { calculateCoverage } from "./calculator";

describe("calculateCoverage", () => {
  it("headline equals the sum of the breakdown, with no upper cap", () => {
    const result = calculateCoverage({
      monthlyIncome: 50_000_000,
      dependents: 5,
      debt: 0,
    });
    expect(result.breakdown.incomeComponent).toBe(6_000_000_000);
    expect(result.breakdown.dependentsComponent).toBe(100_000_000);
    expect(result.estimatedCover).toBe(6_100_000_000);
  });

  it("keeps the minimum cover for tiny inputs", () => {
    const result = calculateCoverage({
      monthlyIncome: 0,
      dependents: 0,
      debt: 0,
    });
    expect(result.estimatedCover).toBe(10_000_000);
  });
});
