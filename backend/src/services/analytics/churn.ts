import { daysBetween, median } from "../../utils/format";
import type { ChurnCustomer, ChurnStatus, ScoredCustomer } from "../types";

const statusOf = (
  daysSince: number,
  interval: number,
  multiplier: number
): ChurnStatus => {
  if (daysSince <= interval) return "active";
  if (daysSince <= interval * multiplier) return "at-risk";
  return "churn";
};

/**
 * Churn rule-based:
 * - Pelanggan >=2 order memakai interval pembeliannya sendiri.
 * - Pelanggan 1 order memakai median interval global.
 * - Interval tidak dibulatkan sebelum status ditentukan.
 * - Order di hari yang sama memakai interval minimum 1 hari.
 * Tidak ada Machine Learning di fungsi ini.
 */
export function assignChurn(
  customers: ScoredCustomer[],
  referenceDate: string,
  multiplier = 2
): ChurnCustomer[] {
  const safeMultiplier =
    Number.isFinite(multiplier) && multiplier >= 1 ? multiplier : 2;

  const intervals = customers
    .filter((customer) => customer.ordersCount >= 2)
    .map((customer) => {
      const span = daysBetween(customer.firstOrderAt, customer.lastOrderAt);
      return span / (customer.ordersCount - 1);
    })
    .filter((interval) => interval > 0);

  const globalInterval = median(intervals) || 30;

  return customers.map((customer) => {
    const ownInterval =
      customer.ordersCount >= 2
        ? daysBetween(customer.firstOrderAt, customer.lastOrderAt) /
          (customer.ordersCount - 1)
        : 0;

    const interval =
      customer.ordersCount >= 2
        ? Math.max(1, ownInterval)
        : Math.max(1, globalInterval);
    const daysSinceLast = daysBetween(customer.lastOrderAt, referenceDate);

    return {
      ...customer,
      daysSinceLast,
      churnStatus: statusOf(daysSinceLast, interval, safeMultiplier),
    };
  });
}
