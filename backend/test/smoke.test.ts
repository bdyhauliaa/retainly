import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { cleanRows } from "../src/services/csv/cleaner";
import { parseCsv } from "../src/services/csv/parser";

test("smoke: CSV valid terbaca dan dibersihkan", () => {
  const file = path.resolve("test", "fixtures", "valid-min.csv");
  const parsed = parseCsv(fs.readFileSync(file));
  const cleaned = cleanRows(parsed.rows);

  assert.equal(parsed.missing.length, 0, "tidak boleh ada kolom wajib hilang");
  assert.equal(cleaned.orders.length, 2, "dua order valid harus terbaca");
  assert.equal(cleaned.errors.length, 0, "tidak boleh ada error cleaning");
  assert.equal(
    cleaned.orders.reduce((sum, order) => sum + order.total, 0),
    150_000,
    "total monetary harus sesuai"
  );
});
