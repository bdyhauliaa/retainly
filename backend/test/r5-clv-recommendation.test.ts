import { test } from "node:test";
import assert from "node:assert/strict";
import { assignClv } from "../src/services/analytics/clv";
import {
  CHURN_RECOMMENDATIONS,
  RECOMMENDATION_RULES,
  recommendationForCustomer,
  renderTemplate,
} from "../src/services/recommendation";
import type { ChurnCustomer } from "../src/services/types";
import { daysBetween } from "../src/utils/format";

const makeCustomer = (
  overrides: Partial<ChurnCustomer> = {}
): ChurnCustomer => ({
  externalId: "C-1",
  name: "Pelanggan",
  firstOrderAt: "2024-01-01",
  lastOrderAt: "2024-01-01",
  ordersCount: 1,
  totalSpend: 100_000,
  rfmR: 3,
  rfmF: 3,
  rfmM: 3,
  rfmScore: "333",
  segment: "Potential",
  churnStatus: "active",
  daysSinceLast: 0,
  ...overrides,
});

test("R5: CLV satu order memakai minimum 3 bulan observasi", () => {
  const [result] = assignClv([makeCustomer()], 0.3, 12);

  assert.equal(result.clvHistorical, 100_000);
  assert.equal(result.avgOrderValue, 100_000);
  assert.equal(result.clvEstimate, 120_000);
});

test("R5: dua order dalam waktu singkat juga memakai minimum 3 bulan", () => {
  const [result] = assignClv([
    makeCustomer({
      firstOrderAt: "2024-01-01",
      lastOrderAt: "2024-01-10",
      ordersCount: 2,
      totalSpend: 200_000,
    }),
  ]);

  assert.equal(result.avgOrderValue, 100_000);
  assert.equal(result.clvEstimate, 240_000);
  assert.equal(result.clvHistorical, 200_000);
});

test("R5: riwayat panjang memakai bulan observasi sebenarnya", () => {
  const firstOrderAt = "2024-01-01";
  const lastOrderAt = "2024-12-31";
  const [result] = assignClv([
    makeCustomer({
      firstOrderAt,
      lastOrderAt,
      ordersCount: 4,
      totalSpend: 400_000,
    }),
  ]);

  const observedMonths = daysBetween(firstOrderAt, lastOrderAt) / 30.44;
  const monthsActive = Math.max(3, observedMonths);
  const expected = Math.round(
    100_000 * ((4 / monthsActive) * 12) * 0.3
  );

  assert.equal(result.clvEstimate, expected);
});

test("R5: margin dan lifespan memengaruhi estimasi CLV", () => {
  const [normal] = assignClv([makeCustomer()], 0.3, 12);
  const [highMargin] = assignClv([makeCustomer()], 0.5, 12);
  const [longLife] = assignClv([makeCustomer()], 0.3, 24);

  assert.ok(highMargin.clvEstimate > normal.clvEstimate);
  assert.equal(longLife.clvEstimate, normal.clvEstimate * 2);
});

test("R5: CLV historis tetap total belanja dan estimasi tidak negatif", () => {
  const [result] = assignClv(
    [makeCustomer({ totalSpend: 123_456, ordersCount: 1 })],
    0.3,
    12
  );

  assert.equal(result.clvHistorical, 123_456);
  assert.ok(result.clvEstimate >= 0);
});

test("R5: assignClv menangani dataset kosong", () => {
  assert.deepEqual(assignClv([]), []);
});

test("R5: status churn menang atas aturan segmen", () => {
  const champions = RECOMMENDATION_RULES.find(
    (rule) => rule.segment === "Champions"
  )!;
  const loyal = RECOMMENDATION_RULES.find((rule) => rule.segment === "Loyal")!;

  assert.equal(
    recommendationForCustomer(champions, "churn").title,
    CHURN_RECOMMENDATIONS.churn.title
  );
  assert.equal(
    recommendationForCustomer(loyal, "at-risk").title,
    CHURN_RECOMMENDATIONS["at-risk"].title
  );
  assert.equal(
    recommendationForCustomer(champions, "active").title,
    champions.title
  );
});

test("R5: rekomendasi fallback dipakai jika segmen tidak ditemukan", () => {
  const selected = recommendationForCustomer(undefined, "active");

  assert.equal(selected.title, "Pertahankan pelanggan");
  assert.match(selected.template, /\{nama\}/);
});

test("R5: dua aturan churn tersedia", () => {
  assert.deepEqual(Object.keys(CHURN_RECOMMENDATIONS).sort(), [
    "at-risk",
    "churn",
  ]);
});

test("R5: renderTemplate mengganti nama dan kategori", () => {
  const rendered = renderTemplate(
    "Hai {nama}, {kategori} untuk {toko}.",
    { name: "Ayu", segment: "Loyal" }
  );
  const fallback = renderTemplate("Hai {nama}", { name: null });

  assert.equal(rendered, "Hai Ayu, produk favorit Kakak untuk kami.");
  assert.equal(fallback, "Hai Kak");
});
