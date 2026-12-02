import { daysBetween } from "../../utils/format";
import type { ChurnCustomer, ValuedCustomer } from "../types";

export function assignClv(
  customers: ChurnCustomer[],
  margin = 0.3,
  lifespanMonths = 12
): ValuedCustomer[] {
  return customers.map((customer) => {
    const monthsActive = Math.max(
      1,
      daysBetween(customer.firstOrderAt, customer.lastOrderAt) / 30.44
    );
    const ordersPerYear = (customer.ordersCount / monthsActive) * 12;
    const averageOrderValue =
      customer.ordersCount > 0 ? customer.totalSpend / customer.ordersCount : 0;

    const clvEstimate = Math.round(
      averageOrderValue *
        ordersPerYear *
        margin *
        (lifespanMonths / 12)
    );

    return {
      ...customer,
      avgOrderValue: Math.round(averageOrderValue),
      clvHistorical: customer.totalSpend,
      clvEstimate: Math.max(0, clvEstimate),
    };
  });
}
