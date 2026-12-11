import { daysBetween } from "../../utils/format";
import type { ChurnCustomer, ValuedCustomer } from "../types";

export const MIN_OBSERVATION_MONTHS = 3;

export function assignClv(
  customers: ChurnCustomer[],
  margin = 0.3,
  lifespanMonths = 12
): ValuedCustomer[] {
  const safeMargin =
    Number.isFinite(margin) && margin >= 0 ? Math.min(1, margin) : 0.3;
  const safeLifespanMonths =
    Number.isFinite(lifespanMonths) && lifespanMonths > 0
      ? lifespanMonths
      : 12;

  return customers.map((customer) => {
    const observedMonths = Math.max(
      1,
      daysBetween(customer.firstOrderAt, customer.lastOrderAt) / 30.44
    );
    const monthsActive = Math.max(MIN_OBSERVATION_MONTHS, observedMonths);
    const ordersPerYear = (customer.ordersCount / monthsActive) * 12;
    const averageOrderValue =
      customer.ordersCount > 0 ? customer.totalSpend / customer.ordersCount : 0;

    const clvEstimate = Math.round(
      averageOrderValue *
        ordersPerYear *
        safeMargin *
        (safeLifespanMonths / 12)
    );

    return {
      ...customer,
      avgOrderValue: Math.round(averageOrderValue),
      clvHistorical: customer.totalSpend,
      clvEstimate: Math.max(0, clvEstimate),
    };
  });
}
