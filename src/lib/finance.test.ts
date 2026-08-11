import { describe, expect, it } from "vitest";
import {
  addMonthsISO,
  computeCategoryTotals,
  computeMonthlyExpenseTotals,
  monthKeyOf,
  savedSince,
} from "./finance";

describe("addMonthsISO", () => {
  it("adds whole months", () => {
    expect(addMonthsISO("2026-01-05", 1)).toBe("2026-02-05");
    expect(addMonthsISO("2026-01-05", 11)).toBe("2026-12-05");
  });

  it("clamps to the shorter month's last day", () => {
    // Jan 31 + 1 month must not overflow into March
    expect(addMonthsISO("2026-01-31", 1)).toBe("2026-02-28");
  });

  it("crosses year boundaries", () => {
    expect(addMonthsISO("2026-11-15", 3)).toBe("2027-02-15");
  });
});

describe("monthKeyOf", () => {
  it("extracts the YYYY-MM prefix", () => {
    expect(monthKeyOf("2026-08-11")).toBe("2026-08");
  });
});

describe("computeCategoryTotals", () => {
  const transactions = [
    { amount: -100, category: "Alimentação", date: "2026-08-05" },
    { amount: -50, category: "Alimentação", date: "2026-08-20" },
    { amount: -30, category: "Transporte", date: "2026-08-10" },
    { amount: -20, category: "Transporte", date: "2026-07-10" }, // different month
    { amount: 5000, category: "Salário", date: "2026-08-01" }, // income, excluded
    { amount: -10, category: null, date: "2026-08-15" },
  ];

  it("sums absolute expenses by category for the given month only", () => {
    const totals = computeCategoryTotals(transactions, "2026-08");
    expect(totals.get("Alimentação")).toBe(150);
    expect(totals.get("Transporte")).toBe(30);
    expect(totals.has("Salário")).toBe(false);
  });

  it("buckets null categories under 'Sem categoria'", () => {
    const totals = computeCategoryTotals(transactions, "2026-08");
    expect(totals.get("Sem categoria")).toBe(10);
  });

  it("returns an empty map for a month with no expenses", () => {
    const totals = computeCategoryTotals(transactions, "2026-01");
    expect(totals.size).toBe(0);
  });
});

describe("computeMonthlyExpenseTotals", () => {
  const transactions = [
    { amount: -100, date: "2026-06-01" },
    { amount: -50, date: "2026-06-15" },
    { amount: -30, date: "2026-07-01" },
    { amount: 1000, date: "2026-07-05" }, // income, excluded
  ];

  it("sums expenses per requested month key, defaulting missing months to 0", () => {
    const result = computeMonthlyExpenseTotals(transactions, ["2026-05", "2026-06", "2026-07"]);
    expect(result).toEqual([
      { key: "2026-05", value: 0 },
      { key: "2026-06", value: 150 },
      { key: "2026-07", value: 30 },
    ]);
  });

  it("preserves the order of the requested month keys", () => {
    const result = computeMonthlyExpenseTotals(transactions, ["2026-07", "2026-06"]);
    expect(result.map((r) => r.key)).toEqual(["2026-07", "2026-06"]);
  });
});

describe("savedSince", () => {
  it("nets income minus expense from the creation date onward", () => {
    const transactions = [
      { amount: 1000, date: "2026-08-01" }, // before goal created — excluded
      { amount: 500, date: "2026-08-10" },
      { amount: -100, date: "2026-08-12" },
    ];
    expect(savedSince(transactions, "2026-08-05T00:00:00.000Z")).toBe(400);
  });

  it("includes transactions dated exactly on the creation day", () => {
    const transactions = [{ amount: 200, date: "2026-08-05" }];
    expect(savedSince(transactions, "2026-08-05T12:00:00.000Z")).toBe(200);
  });

  it("can go negative when expenses outweigh income since creation", () => {
    const transactions = [{ amount: -300, date: "2026-08-06" }];
    expect(savedSince(transactions, "2026-08-05T00:00:00.000Z")).toBe(-300);
  });
});
