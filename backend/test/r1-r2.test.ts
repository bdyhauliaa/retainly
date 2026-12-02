import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanRows,
  normalizeDate,
  normalizeMoney,
} from "../src/services/csv/cleaner";
import { parseCsv } from "../src/services/csv/parser";

const baseRow: Record<string, string> = {
  order_id: "O-1",
  order_date: "2020-01-01",
  customer_id: "C-1",
  total: "100000",
};

const makeRow = (
  overrides: Record<string, string | undefined> = {}
): Record<string, string> => {
  const merged = { ...baseRow, ...overrides };
  return Object.fromEntries(
    Object.entries(merged).filter(([, value]) => value !== undefined)
  ) as Record<string, string>;
};

test("normalizeMoney menerima format rupiah umum", () => {
  assert.equal(normalizeMoney("89000"), 89000);
  assert.equal(normalizeMoney("Rp 89.000"), 89000);
  assert.equal(normalizeMoney("1.234.567"), 1234567);
  assert.equal(normalizeMoney("1,234.56"), 1235);
  assert.equal(normalizeMoney("1.234,56"), 1235);
  assert.equal(normalizeMoney("IDR 1.000"), 1000);
});

test("normalizeMoney menolak notasi dan pemisah yang tidak valid", () => {
  assert.equal(normalizeMoney("1e3"), null);
  assert.equal(normalizeMoney("abc100"), null);
  assert.equal(normalizeMoney("1.2.3"), null);
  assert.equal(normalizeMoney("1,2,3"), null);
  assert.equal(normalizeMoney(""), null);
});

test("normalizeDate menerima format tanggal yang didukung", () => {
  assert.equal(normalizeDate("2020-12-31"), "2020-12-31");
  assert.equal(normalizeDate("2020/12/31"), "2020-12-31");
  assert.equal(normalizeDate("31/12/2020"), "2020-12-31");
  assert.equal(normalizeDate("2020-12-31T10:00:00Z"), "2020-12-31");
  assert.equal(normalizeDate("2020-12-31 10:00:00"), "2020-12-31");
});

test("normalizeDate menolak tanggal tidak valid dan teks tambahan", () => {
  assert.equal(normalizeDate("2020-02-30"), null);
  assert.equal(normalizeDate("2020-01-01garbage"), null);
  assert.equal(normalizeDate("2020-01-01Tgarbage"), null);
  assert.equal(normalizeDate("12/31/2020"), null);
});

test("parser menerima total_amount sebagai alias total", () => {
  const parsed = parseCsv(
    Buffer.from(
      "order_id,order_date,customer_id,total_amount\nO-1,2020-01-01,C-1,100000\n"
    )
  );

  assert.deepEqual(parsed.missing, []);
  assert.ok(parsed.headers.includes("total_amount"));
});

test("parser menerima total dan total_amount sekaligus", () => {
  const parsed = parseCsv(
    Buffer.from(
      "order_id,order_date,customer_id,total,total_amount\nO-1,2020-01-01,C-1,100000,100000\n"
    )
  );

  assert.deepEqual(parsed.missing, []);
});

test("parser melaporkan kolom nominal yang hilang", () => {
  const parsed = parseCsv(
    Buffer.from("order_id,order_date,customer_id\nO-1,2020-01-01,C-1\n")
  );

  assert.deepEqual(parsed.missing, ["total (atau total_amount)"]);
});

test("parser menolak header duplikat", () => {
  assert.throws(
    () =>
      parseCsv(
        Buffer.from(
          "order_id,order_id,order_date,customer_id,total\nO-1,O-2,2020-01-01,C-1,100000\n"
        )
      ),
    /duplikat/i
  );
});

test("parser menolak file kosong dan file tanpa baris data", () => {
  assert.throws(() => parseCsv(Buffer.from("")), /kosong|judul|dibaca/i);
  assert.throws(
    () =>
      parseCsv(
        Buffer.from("order_id,order_date,customer_id,total\n")
      ),
    /baris data/i
  );
});

test("cleaner menyimpan order valid dari total_amount", () => {
  const result = cleanRows([
    makeRow({ total: undefined, total_amount: "Rp 100.000" }),
  ]);

  assert.equal(result.orders.length, 1);
  assert.equal(result.orders[0].total, 100000);
  assert.equal(result.errorTotal, 0);
  assert.equal(result.warningTotal, 0);
});

test("cleaner menerima total dan total_amount yang sama", () => {
  const result = cleanRows([
    makeRow({ total: "100.000", total_amount: "100000" }),
  ]);

  assert.equal(result.orders.length, 1);
  assert.equal(result.errorTotal, 0);
});

test("cleaner menolak total dan total_amount yang berbeda", () => {
  const result = cleanRows([
    makeRow({ total: "100000", total_amount: "90000" }),
  ]);

  assert.equal(result.orders.length, 0);
  assert.match(result.errors[0].reason, /berbeda/);
});

test("cleaner menolak nominal kosong, tidak valid, dan non-positif", () => {
  const result = cleanRows([
    makeRow({ total: undefined }),
    makeRow({ order_id: "O-2", total: "1e3" }),
    makeRow({ order_id: "O-3", total: "-500" }),
  ]);

  assert.equal(result.orders.length, 0);
  assert.equal(result.errorTotal, 3);
  assert.equal(result.errorCounts["total atau total_amount kosong"], 1);
  assert.equal(result.errorCounts["total tidak valid"], 1);
  assert.equal(result.errorCounts["total nol atau negatif"], 1);
});

test("cleaner menolak tanggal masa depan dan tanggal tidak valid", () => {
  const result = cleanRows([
    makeRow({ order_date: "2099-01-01" }),
    makeRow({ order_id: "O-2", order_date: "2020-02-30" }),
  ]);

  assert.equal(result.orders.length, 0);
  assert.equal(result.errorCounts["order_date di masa depan"], 1);
  assert.equal(result.errorCounts["order_date tidak valid"], 1);
});

test("cleaner membuang status non-revenue dan memberi warning status asing", () => {
  const cancelled = cleanRows([makeRow({ status: "refunded" })]);
  const unknown = cleanRows([
    makeRow({ order_id: "O-2", status: "on_hold" }),
  ]);

  assert.equal(cancelled.orders.length, 0);
  assert.match(cancelled.errors[0].reason, /refunded/);
  assert.equal(unknown.orders.length, 1);
  assert.equal(unknown.warningTotal, 1);
  assert.match(unknown.warnings[0].reason, /tidak dikenali/);
});

test("cleaner membuang status pending dan processing", () => {
  const result = cleanRows([
    makeRow({ status: "pending" }),
    makeRow({ order_id: "O-2", status: "processing" }),
  ]);

  assert.equal(result.orders.length, 0);
  assert.equal(result.errorTotal, 2);
  assert.equal(result.errorCounts["status pending diabaikan"], 1);
  assert.equal(result.errorCounts["status processing diabaikan"], 1);
});

test("cleaner membuang order_id duplikat", () => {
  const result = cleanRows([
    makeRow(),
    makeRow({ order_id: "O-1", total: "200000" }),
  ]);

  assert.equal(result.orders.length, 1);
  assert.equal(result.discarded, 1);
  assert.equal(result.errorCounts["order_id duplikat"], 1);
});

test("cleaner memvalidasi qty dan price sebagai metadata opsional", () => {
  const result = cleanRows([
    makeRow({ qty: "x", price: "abc" }),
    makeRow({ order_id: "O-2", qty: "2", price: "50.000" }),
  ]);

  assert.equal(result.orders.length, 2);
  assert.equal(result.warningTotal, 2);
  assert.equal(result.warningCounts["qty tidak valid; metadata diabaikan"], 1);
  assert.equal(
    result.warningCounts["price tidak valid; metadata diabaikan"],
    1
  );
});

test("cleaner menghitung alasan error secara agregat", () => {
  const result = cleanRows([
    makeRow({ total: "abc" }),
    makeRow({ order_id: "O-2", total: "abc" }),
    makeRow({ order_id: "O-3", customer_id: "" }),
  ]);

  assert.equal(result.errorTotal, 3);
  assert.equal(result.errorCounts["total tidak valid"], 2);
  assert.equal(result.errorCounts["customer_id kosong"], 1);
});
