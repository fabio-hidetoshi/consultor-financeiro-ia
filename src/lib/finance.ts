export type MinimalTransaction = { amount: number; date: string };
export type CategorizedTransaction = MinimalTransaction & { category: string | null };

/** Adds `months` calendar months to an ISO date string, clamping to the
 * shorter month's last day (e.g. Jan 31 + 1 month -> Feb 28/29). */
export function addMonthsISO(dateStr: string, months: number): string {
  const d = new Date(dateStr + "T00:00:00");
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() !== day) d.setDate(0);
  return d.toISOString().slice(0, 10);
}

export function monthKeyOf(dateStr: string): string {
  return dateStr.slice(0, 7);
}

/** Sum of absolute expense amounts (negative transactions) per category,
 * restricted to the given YYYY-MM month key. */
export function computeCategoryTotals(
  transactions: CategorizedTransaction[],
  monthKey: string,
): Map<string, number> {
  const totals = new Map<string, number>();
  for (const t of transactions) {
    if (t.amount >= 0) continue;
    if (monthKeyOf(t.date) !== monthKey) continue;
    const key = t.category ?? "Sem categoria";
    totals.set(key, (totals.get(key) ?? 0) + Math.abs(t.amount));
  }
  return totals;
}

/** Sum of absolute expense amounts per month, for exactly the given list of
 * YYYY-MM month keys (missing months come back as 0). */
export function computeMonthlyExpenseTotals(
  transactions: MinimalTransaction[],
  monthKeys: string[],
): { key: string; value: number }[] {
  const totals = new Map<string, number>();
  for (const t of transactions) {
    if (t.amount >= 0) continue;
    const key = monthKeyOf(t.date);
    totals.set(key, (totals.get(key) ?? 0) + Math.abs(t.amount));
  }
  return monthKeys.map((key) => ({ key, value: totals.get(key) ?? 0 }));
}

/** Net amount (income minus expense) saved since a goal's creation date. */
export function savedSince(transactions: MinimalTransaction[], createdAt: string): number {
  const createdDate = createdAt.slice(0, 10);
  return transactions
    .filter((t) => t.date >= createdDate)
    .reduce((sum, t) => sum + t.amount, 0);
}
