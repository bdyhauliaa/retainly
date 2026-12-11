import { daysBetween } from "../../utils/format";
import type { CustomerAggregate, ScoredCustomer } from "../types";

/**
 * Memberi skor 1–5 untuk setiap nilai unik dengan midrank.
 * Nilai yang sama mendapat skor yang sama, termasuk saat semua nilai sama.
 */
export function buildRankScores(values: number[]): Map<number, number> {
  const scores = new Map<number, number>();

  if (values.length <= 1) {
    for (const value of values) scores.set(value, 3);
    return scores;
  }

  const sorted = [...values].sort((a, b) => a - b);

  for (let start = 0; start < sorted.length; ) {
    let end = start;
    while (end + 1 < sorted.length && sorted[end + 1] === sorted[start]) {
      end += 1;
    }

    const less = start;
    const equal = end - start + 1;
    const percentile = (less + (equal - 1) / 2) / (sorted.length - 1);
    const score = Math.min(
      5,
      Math.max(1, 1 + Math.floor(percentile * 4.999))
    );

    scores.set(sorted[start], score);
    start = end + 1;
  }

  return scores;
}

export function segmentOf(r: number, f: number, isNew = false): string {
  if (isNew) return "New";
  if (r >= 4 && f >= 4) return "Champions";
  if (r >= 3 && f >= 3) return "Loyal";
  if (r <= 2 && f >= 3) return "At Risk";
  if (r >= 4 && f <= 2) return "Potential";
  return "Hibernating";
}

export function assignRfm(
  customers: CustomerAggregate[],
  referenceDate: string
): ScoredCustomer[] {
  if (customers.length === 0) return [];

  // Tanpa pembanding, percentile tidak bermakna. Pakai fallback absolut.
  if (customers.length === 1) {
    const customer = customers[0];
    const r = 5;
    const f = Math.min(5, Math.max(1, customer.ordersCount));
    const m = 3;
    const isNew =
      customer.ordersCount === 1 &&
      daysBetween(customer.firstOrderAt, referenceDate) <= 30;

    return [
      {
        ...customer,
        rfmR: r,
        rfmF: f,
        rfmM: m,
        rfmScore: `${r}${f}${m}`,
        segment: segmentOf(r, f, isNew),
      },
    ];
  }

  const recency = customers.map((c) => daysBetween(c.lastOrderAt, referenceDate));
  const frequency = customers.map((c) => c.ordersCount);
  const monetary = customers.map((c) => c.totalSpend);

  const recencyScores = buildRankScores(recency);
  const frequencyScores = buildRankScores(frequency);
  const monetaryScores = buildRankScores(monetary);

  return customers.map((customer, index) => {
    const r = 6 - (recencyScores.get(recency[index]) ?? 3);
    const f = frequencyScores.get(frequency[index]) ?? 3;
    const m = monetaryScores.get(monetary[index]) ?? 3;
    const isNew =
      customer.ordersCount === 1 &&
      daysBetween(customer.firstOrderAt, referenceDate) <= 30;

    return {
      ...customer,
      rfmR: r,
      rfmF: f,
      rfmM: m,
      rfmScore: `${r}${f}${m}`,
      segment: segmentOf(r, f, isNew),
    };
  });
}

export interface RfmMatrixCell {
  r: number;
  f: number;
  customers: number;
  revenue: number;
}

export interface RfmMatrix {
  cells: RfmMatrixCell[];
  totals: { customers: number; revenue: number };
}

export function buildRfmMatrix(
  rows: { r: number; f: number; customers: number; revenue: number }[]
): RfmMatrix {
  const byKey = new Map<string, { customers: number; revenue: number }>();

  for (const row of rows) {
    if (row.r < 1 || row.r > 5 || row.f < 1 || row.f > 5) continue;
    byKey.set(`${row.r}:${row.f}`, {
      customers: row.customers,
      revenue: row.revenue,
    });
  }

  const cells: RfmMatrixCell[] = [];
  let totalCustomers = 0;
  let totalRevenue = 0;

  for (let r = 1; r <= 5; r += 1) {
    for (let f = 1; f <= 5; f += 1) {
      const value = byKey.get(`${r}:${f}`) ?? { customers: 0, revenue: 0 };
      cells.push({ r, f, ...value });
      totalCustomers += value.customers;
      totalRevenue += value.revenue;
    }
  }

  return {
    cells,
    totals: { customers: totalCustomers, revenue: totalRevenue },
  };
}
