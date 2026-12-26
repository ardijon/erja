import { describe, expect, it } from "vitest";

import { calculateCoverage } from "./calculator";
import { moneyFromDb, moneyToDb, serializeLeadMoney } from "./money";

describe("money (Lead BigInt boundary)", () => {
  it("round-trips a 6.1B toman estimatedCover above the int4 ceiling", () => {
    // ورودی واقعی مالک: درآمد ۵۰ میلیون، ۵ وابسته، بدهی صفر
    const { estimatedCover } = calculateCoverage({
      monthlyIncome: 50_000_000,
      dependents: 5,
      debt: 0,
    });
    expect(estimatedCover).toBe(6_100_000_000);
    expect(estimatedCover).toBeGreaterThan(2_147_483_647);

    const stored = moneyToDb(estimatedCover);
    expect(stored).toBe(BigInt(6_100_000_000));
    expect(moneyFromDb(stored)).toBe(6_100_000_000);
  });

  it("serializes lead money fields to JSON-safe numbers", () => {
    const lead = {
      id: "lead-1",
      monthlyIncome: BigInt(50_000_000),
      debt: null,
      estimatedCover: BigInt(6_100_000_000),
      currentCoverage: BigInt(200_000_000),
      savings: null,
      annualExpenses: BigInt(600_000_000),
    };
    const serialized = serializeLeadMoney(lead);
    expect(() => JSON.stringify(serialized)).not.toThrow();
    expect(JSON.parse(JSON.stringify(serialized)).estimatedCover).toBe(
      6_100_000_000,
    );
    expect(serialized.debt).toBeNull();
  });

  it("keeps null/undefined as null", () => {
    expect(moneyToDb(null)).toBeNull();
    expect(moneyToDb(undefined)).toBeNull();
    expect(moneyFromDb(null)).toBeNull();
    expect(moneyFromDb(undefined)).toBeNull();
  });
});
