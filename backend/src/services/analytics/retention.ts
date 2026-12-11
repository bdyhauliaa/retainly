export interface CohortRow {
  cohort: string;
  size: number;
  months: { offset: number; retained: number; rate: number }[];
}

export interface MonthlyRetentionRow {
  month: string;
  eligible: number;
  retained: number;
  rate: number;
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

const monthDistance = (from: string, to: string): number => {
  const [fromYear, fromMonth] = from.split("-").map(Number);
  const [toYear, toMonth] = to.split("-").map(Number);
  return (toYear - fromYear) * 12 + (toMonth - fromMonth);
};

export function buildCohorts(
  firstOrderByCustomer: Map<string, string>,
  orderMonthsByCustomer: Map<string, Set<string>>,
  latestMonth?: string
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

    const maxOffset = latestMonth
      ? Math.min(11, Math.max(0, monthDistance(cohort, latestMonth)))
      : 11;
    const months = [];

    for (let offset = 0; offset <= maxOffset; offset += 1) {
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

/**
 * Retensi bulanan: dari pelanggan yang aktif bulan lalu, berapa yang kembali
 * aktif bulan ini. Bulan pertama tidak punya pembanding sehingga dilewati.
 */
export function buildMonthlyRetention(
  orderMonthsByCustomer: Map<string, Set<string>>,
  months = 12
): MonthlyRetentionRow[] {
  const activeByMonth = new Map<string, Set<string>>();

  for (const [customerId, customerMonths] of orderMonthsByCustomer) {
    for (const month of customerMonths) {
      const active = activeByMonth.get(month) ?? new Set<string>();
      active.add(customerId);
      activeByMonth.set(month, active);
    }
  }

  const rows: MonthlyRetentionRow[] = [];

  for (const month of [...activeByMonth.keys()].sort()) {
    const previous = activeByMonth.get(addMonths(month, -1));
    if (!previous || previous.size === 0) continue;

    const current = activeByMonth.get(month) ?? new Set<string>();
    let retained = 0;

    for (const customerId of previous) {
      if (current.has(customerId)) retained += 1;
    }

    rows.push({
      month,
      eligible: previous.size,
      retained,
      rate: retained / previous.size,
    });
  }

  const limit = Number.isFinite(months)
    ? Math.min(36, Math.max(1, Math.floor(months)))
    : 12;

  return rows.slice(-limit);
}
