import { daysBetween } from "../../utils/format";
import type { CustomerAggregate, ScoredCustomer } from "../types";

export function scoreByRank(value: number, ascending: number[]): number {
  if (ascending.length <= 1) return 3;

  let index = ascending.findIndex((item) => item >= value);
  if (index < 0) index = ascending.length - 1;

  const percentile = index / (ascending.length - 1);
  return Math.min(5, Math.max(1, 1 + Math.floor(percentile * 4.999)));
}

export function segmentOf(r: number, f: number): string {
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
  const recency = customers.map((c) => daysBetween(c.lastOrderAt, referenceDate));
  const frequency = customers.map((c) => c.ordersCount);
  const monetary = customers.map((c) => c.totalSpend);

  const sortedRecency = [...recency].sort((a, b) => a - b);
  const sortedFrequency = [...frequency].sort((a, b) => a - b);
  const sortedMonetary = [...monetary].sort((a, b) => a - b);

  return customers.map((customer, index) => {
    const r = 6 - scoreByRank(recency[index], sortedRecency);
    const f = scoreByRank(frequency[index], sortedFrequency);
    const m = scoreByRank(monetary[index], sortedMonetary);

    return {
      ...customer,
      rfmR: r,
      rfmF: f,
      rfmM: m,
      rfmScore: `${r}${f}${m}`,
      segment: segmentOf(r, f),
    };
  });
}
