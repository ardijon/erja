import { describe, expect, it } from "vitest";

import { normalizeIranianMobile } from "./phone";

describe("normalizeIranianMobile", () => {
  it.each([
    ["09123456789", "09123456789"],
    ["۰۹۱۲ ۳۴۵ ۶۷۸۹", "09123456789"],
    ["+98 912 345 6789", "09123456789"],
    ["9123456789", "09123456789"],
    ["02112345678", null],
    ["0912", null],
  ])("%s → %s", (raw, expected) => {
    expect(normalizeIranianMobile(raw)).toBe(expected);
  });
});
