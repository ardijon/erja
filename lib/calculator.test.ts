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

import { calculateGap } from "./calculator";

describe("calculateGap", () => {
  it("computes gap from annual expenses minus coverage and savings, no upper cap", () => {
    const result = calculateGap({
      monthlyIncome: 50_000_000,
      dependents: 5,
      debt: 0,
      currentCoverage: 200_000_000,
      savings: 100_000_000,
      annualExpenses: 600_000_000,
    });
    // 600M*10 + 5*20M - 200M - 100M = 5.8B (above the old 1B cap)
    expect(result.coverageGap).toBe(5_800_000_000);
    expect(result.estimatedCover).toBe(5_800_000_000);
    expect(result.breakdown.annualNeed).toBe(600_000_000);
  });

  it("falls back to monthly income x12 when annual expenses is 0", () => {
    const result = calculateGap({
      monthlyIncome: 10_000_000,
      dependents: 0,
      debt: 50_000_000,
      currentCoverage: 0,
      savings: 0,
      annualExpenses: 0,
    });
    expect(result.coverageGap).toBe(1_250_000_000);
  });

  it("keeps minimum cover and reports negative gap when already covered", () => {
    const result = calculateGap({
      monthlyIncome: 10_000_000,
      dependents: 0,
      debt: 0,
      currentCoverage: 2_000_000_000,
      savings: 0,
      annualExpenses: 0,
    });
    expect(result.coverageGap).toBe(-800_000_000);
    expect(result.estimatedCover).toBe(10_000_000);
  });

  it("rejects negative inputs", () => {
    expect(() =>
      calculateGap({
        monthlyIncome: 0,
        dependents: 0,
        debt: 0,
        currentCoverage: -1,
        savings: 0,
        annualExpenses: 0,
      }),
    ).toThrow(RangeError);
  });
});
