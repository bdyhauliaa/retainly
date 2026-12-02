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

export function assignChurn(
  customers: ScoredCustomer[],
  referenceDate: string,
  multiplier = 2
): ChurnCustomer[] {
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

    const interval = Math.max(1, ownInterval > 0 ? ownInterval : globalInterval);
    const daysSinceLast = daysBetween(customer.lastOrderAt, referenceDate);

    return {
      ...customer,
      daysSinceLast,
      intervalDays: Math.round(interval),
      churnStatus: statusOf(daysSinceLast, interval, multiplier),
    };
  });
}
