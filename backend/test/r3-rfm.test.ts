import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assignRfm,
  buildRankScores,
  buildRfmMatrix,
  segmentOf,
} from "../src/services/analytics/rfm";
import type { CustomerAggregate } from "../src/services/types";

const referenceDate = "2024-06-30";

const makeCustomer = (
  externalId: string,
  lastOrderAt: string,
  ordersCount: number,
  totalSpend: number
): CustomerAggregate => ({
  externalId,
  name: externalId,
  firstOrderAt: "2024-01-01",
  lastOrderAt,
  ordersCount,
  totalSpend,
});

const scoreList = (values: number[]): number[] => {
  const scores = buildRankScores(values);
  return values.map((value) => scores.get(value)!);
};

test("R3: buildRankScores memberi skor 1-5 pada nilai unik", () => {
  assert.deepEqual(scoreList([10, 20, 30, 40, 50]), [1, 2, 3, 4, 5]);
});

test("R3: ties mendapat skor yang sama, termasuk ties di atas", () => {
  assert.deepEqual(scoreList([10, 10, 20, 30, 40]), [1, 1, 3, 4, 5]);
  assert.deepEqual(scoreList([10, 20, 30, 40, 40]), [1, 2, 3, 5, 5]);
});

test("R3: semua nilai sama menghasilkan skor netral 3", () => {
  assert.deepEqual(scoreList([5, 5, 5, 5]), [3, 3, 3, 3]);
});

test("R3: buildRankScores menangani array kosong dan satu nilai", () => {
  assert.deepEqual(scoreList([]), []);
  assert.deepEqual(scoreList([5]), [3]);
});

test("R3: assignRfm menghasilkan skor dan segmen yang konsisten", () => {
  const customers = [
    makeCustomer("A", "2024-06-01", 1, 100),
    makeCustomer("B", "2024-06-10", 2, 200),
    makeCustomer("C", "2024-06-20", 3, 300),
    makeCustomer("D", "2024-06-25", 4, 400),
    makeCustomer("E", "2024-06-30", 5, 500),
  ];

  const result = assignRfm(customers, referenceDate);

  assert.deepEqual(
    result.map((customer) => [
      customer.externalId,
      customer.rfmScore,
      customer.segment,
    ]),
    [
      ["A", "111", "Hibernating"],
      ["B", "222", "Hibernating"],
      ["C", "333", "Loyal"],
      ["D", "444", "Champions"],
      ["E", "555", "Champions"],
    ]
  );

  for (const customer of result) {
    assert.ok(customer.rfmR >= 1 && customer.rfmR <= 5);
    assert.ok(customer.rfmF >= 1 && customer.rfmF <= 5);
    assert.ok(customer.rfmM >= 1 && customer.rfmM <= 5);
    assert.equal(customer.totalSpend, customer.rfmM * 100);
  }
});

test("R3: dataset satu pelanggan memakai fallback absolut", () => {
  const oneOrder = assignRfm(
    [makeCustomer("A", "2024-06-30", 1, 100)],
    referenceDate
  );
  const fiveOrders = assignRfm(
    [makeCustomer("B", "2024-06-30", 5, 500)],
    referenceDate
  );

  assert.equal(oneOrder[0].rfmScore, "513");
  assert.equal(oneOrder[0].segment, "Potential");
  assert.equal(fiveOrders[0].rfmScore, "553");
  assert.equal(fiveOrders[0].segment, "Champions");
});

test("R3: batas setiap segmen sesuai aturan", () => {
  assert.equal(segmentOf(4, 4), "Champions");
  assert.equal(segmentOf(3, 3), "Loyal");
  assert.equal(segmentOf(2, 3), "At Risk");
  assert.equal(segmentOf(4, 2), "Potential");
  assert.equal(segmentOf(2, 2), "Hibernating");
  assert.equal(segmentOf(3, 2), "Hibernating");
});

test("R3: semua nilai sama tetap mendapat skor netral", () => {
  const result = assignRfm(
    [
      makeCustomer("A", "2024-06-30", 1, 100),
      makeCustomer("B", "2024-06-30", 1, 100),
      makeCustomer("C", "2024-06-30", 1, 100),
    ],
    referenceDate
  );

  assert.deepEqual(
    result.map((customer) => [
      customer.rfmR,
      customer.rfmF,
      customer.rfmM,
    ]),
    [
      [3, 3, 3],
      [3, 3, 3],
      [3, 3, 3],
    ]
  );
  assert.ok(result.every((customer) => customer.segment === "Loyal"));
});

test("R3: buildRfmMatrix selalu mengembalikan 25 sel", () => {
  const matrix = buildRfmMatrix([
    { r: 1, f: 1, customers: 2, revenue: 100 },
    { r: 5, f: 4, customers: 1, revenue: 50 },
  ]);

  const find = (r: number, f: number) =>
    matrix.cells.find((cell) => cell.r === r && cell.f === f)!;

  assert.equal(matrix.cells.length, 25);
  assert.deepEqual(find(1, 1), { r: 1, f: 1, customers: 2, revenue: 100 });
  assert.deepEqual(find(3, 3), { r: 3, f: 3, customers: 0, revenue: 0 });
  assert.deepEqual(find(5, 4), { r: 5, f: 4, customers: 1, revenue: 50 });
  assert.deepEqual(matrix.totals, { customers: 3, revenue: 150 });
});

test("R3: buildRfmMatrix menangani data kosong", () => {
  const matrix = buildRfmMatrix([]);

  assert.equal(matrix.cells.length, 25);
  assert.deepEqual(matrix.totals, { customers: 0, revenue: 0 });
  assert.ok(matrix.cells.every((cell) => cell.customers === 0));
});
