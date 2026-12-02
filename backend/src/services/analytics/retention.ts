export interface CohortRow {
  cohort: string;
  size: number;
  months: { offset: number; retained: number; rate: number }[];
}

const monthOf = (isoDate: string) => isoDate.slice(0, 7);

const addMonths = (month: string, offset: number): string => {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(
    2,
    "0"
  )}`;
};

export function buildCohorts(
  firstOrderByCustomer: Map<string, string>,
  orderMonthsByCustomer: Map<string, Set<string>>
): CohortRow[] {
  const cohortMap = new Map<string, string[]>();

  for (const [customerId, firstOrder] of firstOrderByCustomer) {
    const cohort = monthOf(firstOrder);
    const bucket = cohortMap.get(cohort) ?? [];
    bucket.push(customerId);
    cohortMap.set(cohort, bucket);
  }

  const cohorts: CohortRow[] = [];

  for (const [cohort, customerIds] of [...cohortMap.entries()].sort()) {
    const size = customerIds.length;
    if (size === 0) continue;

    const activeMonths = new Set<string>();
    for (const customerId of customerIds) {
      for (const month of orderMonthsByCustomer.get(customerId) ?? []) {
        activeMonths.add(month);
      }
    }

    const months = [];
    for (let offset = 0; offset < 12; offset += 1) {
      const target = addMonths(cohort, offset);
      const retained = customerIds.filter((customerId) =>
        (orderMonthsByCustomer.get(customerId) ?? new Set()).has(target)
      ).length;

      months.push({
        offset,
        retained,
        rate: size > 0 ? retained / size : 0,
      });
    }

    cohorts.push({ cohort, size, months });
  }

  return cohorts.slice(-12);
}
