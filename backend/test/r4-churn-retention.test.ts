import { test } from "node:test";
import assert from "node:assert/strict";
import { assignChurn } from "../src/services/analytics/churn";
import {
  buildCohorts,
  buildMonthlyRetention,
} from "../src/services/analytics/retention";
import type { ScoredCustomer } from "../src/services/types";

const referenceDate = "2024-04-01";

const isoDaysAgo = (iso: string, days: number): string => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
};

const makeScored = (
  externalId: string,
  firstOrderAt: string,
  lastOrderAt: string,
  ordersCount: number,
  totalSpend = 100
): ScoredCustomer => ({
  externalId,
  name: externalId,
  firstOrderAt,
  lastOrderAt,
  ordersCount,
  totalSpend,
  rfmR: 3,
  rfmF: 3,
  rfmM: 3,
  rfmScore: "333",
  segment: "Loyal",
});

const twoOrders = (
  externalId: string,
  daysSinceLast: number,
  intervalDays = 30
): ScoredCustomer => {
  const lastOrderAt = isoDaysAgo(referenceDate, daysSinceLast);
  const firstOrderAt = isoDaysAgo(lastOrderAt, intervalDays);
  return makeScored(externalId, firstOrderAt, lastOrderAt, 2);
};

const oneOrder = (
  externalId: string,
  daysSinceLast: number
): ScoredCustomer => {
  const lastOrderAt = isoDaysAgo(referenceDate, daysSinceLast);
  return makeScored(externalId, lastOrderAt, lastOrderAt, 1);
};

const byId = (rows: ReturnType<typeof assignChurn>, id: string) => {
  const row = rows.find((item) => item.externalId === id);
  assert.ok(row, `pelanggan ${id} harus ada`);
  return row;
};

test("R4: batas active, at-risk, dan churn menggunakan interval pembelian", () => {
  const result = assignChurn(
    [
      twoOrders("active", 30),
      twoOrders("risk", 60),
      twoOrders("churn", 61),
    ],
    referenceDate,
    2
  );

  assert.equal(byId(result, "active").churnStatus, "active");
  assert.equal(byId(result, "risk").churnStatus, "at-risk");
  assert.equal(byId(result, "churn").churnStatus, "churn");
  assert.equal(byId(result, "active").daysSinceLast, 30);
  assert.equal(byId(result, "risk").daysSinceLast, 60);
  assert.equal(byId(result, "churn").daysSinceLast, 61);
});

test("R4: multiplier mengubah batas risiko", () => {
  const strict = assignChurn([twoOrders("A", 45)], referenceDate, 1);
  const normal = assignChurn([twoOrders("B", 45)], referenceDate, 2);

  assert.equal(strict[0].churnStatus, "churn");
  assert.equal(normal[0].churnStatus, "at-risk");
});

test("R4: pelanggan satu order memakai median interval global", () => {
  const result = assignChurn(
    [
      twoOrders("m1", 0, 10),
      twoOrders("m2", 0, 20),
      twoOrders("m3", 0, 30),
      oneOrder("a", 20),
      oneOrder("b", 21),
      oneOrder("c", 41),
    ],
    referenceDate,
    2
  );

  assert.equal(byId(result, "a").churnStatus, "active");
  assert.equal(byId(result, "b").churnStatus, "at-risk");
  assert.equal(byId(result, "c").churnStatus, "churn");
});

test("R4: tanpa pelanggan multi-order, interval global fallback 30 hari", () => {
  const result = assignChurn(
    [
      oneOrder("a", 30),
      oneOrder("b", 31),
      oneOrder("c", 60),
      oneOrder("d", 61),
    ],
    referenceDate,
    2
  );

  assert.equal(byId(result, "a").churnStatus, "active");
  assert.equal(byId(result, "b").churnStatus, "at-risk");
  assert.equal(byId(result, "c").churnStatus, "at-risk");
  assert.equal(byId(result, "d").churnStatus, "churn");
});

test("R4: order di hari yang sama memakai interval minimum 1 hari", () => {
  const sameDay = (id: string, daysSinceLast: number) => {
    const lastOrderAt = isoDaysAgo(referenceDate, daysSinceLast);
    return makeScored(id, lastOrderAt, lastOrderAt, 2);
  };

  const result = assignChurn(
    [sameDay("a", 1), sameDay("b", 2), sameDay("c", 3)],
    referenceDate,
    2
  );

  assert.equal(byId(result, "a").churnStatus, "active");
  assert.equal(byId(result, "b").churnStatus, "at-risk");
  assert.equal(byId(result, "c").churnStatus, "churn");
});

test("R4: assignChurn tidak mengubah data agregat pelanggan", () => {
  const result = assignChurn(
    [makeScored("A", "2024-01-01", "2024-03-01", 3, 750)],
    referenceDate,
    2
  );

  assert.equal(result[0].name, "A");
  assert.equal(result[0].ordersCount, 3);
  assert.equal(result[0].totalSpend, 750);
  assert.equal(result[0].rfmScore, "333");
});

test("R4: cohort retention menghitung M0 dan bulan berikutnya", () => {
  const firstOrderByCustomer = new Map([
    ["A", "2024-01-15"],
    ["B", "2024-01-20"],
    ["C", "2024-02-10"],
  ]);
  const orderMonths = new Map([
    ["A", new Set(["2024-01", "2024-02"])],
    ["B", new Set(["2024-01"])],
    ["C", new Set(["2024-02"])],
  ]);

  const cohorts = buildCohorts(firstOrderByCustomer, orderMonths);
  const january = cohorts.find((row) => row.cohort === "2024-01");
  const february = cohorts.find((row) => row.cohort === "2024-02");

  assert.ok(january);
  assert.ok(february);
  assert.equal(january.size, 2);
  assert.equal(january.months[0].rate, 1);
  assert.equal(january.months[1].retained, 1);
  assert.equal(january.months[1].rate, 0.5);
  assert.equal(february.size, 1);
  assert.equal(february.months[0].rate, 1);
});

test("R4: retensi bulanan memakai pelanggan aktif bulan sebelumnya", () => {
  const orderMonths = new Map([
    ["A", new Set(["2024-01", "2024-02", "2024-03"])],
    ["B", new Set(["2024-01"])],
    ["C", new Set(["2024-02"])],
  ]);

  const rows = buildMonthlyRetention(orderMonths, 12);

  assert.deepEqual(rows, [
    { month: "2024-02", eligible: 2, retained: 1, rate: 0.5 },
    { month: "2024-03", eligible: 2, retained: 1, rate: 0.5 },
  ]);
});

test("R4: retensi bulanan menangani pergantian tahun", () => {
  const orderMonths = new Map([
    ["A", new Set(["2023-12", "2024-01"])],
    ["B", new Set(["2023-12"])],
  ]);

  const rows = buildMonthlyRetention(orderMonths, 12);

  assert.deepEqual(rows, [
    { month: "2024-01", eligible: 2, retained: 1, rate: 0.5 },
  ]);
});

test("R4: retensi bulanan bisa dibatasi dan menangani data kosong", () => {
  const orderMonths = new Map([
    ["A", new Set(["2024-01", "2024-02", "2024-03"])],
    ["B", new Set(["2024-01", "2024-02"])],
  ]);

  const limited = buildMonthlyRetention(orderMonths, 1);
  assert.equal(limited.length, 1);
  assert.equal(limited[0].month, "2024-03");

  assert.deepEqual(buildMonthlyRetention(new Map()), []);
  assert.deepEqual(buildCohorts(new Map(), new Map()), []);
});
