import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assertCustomerLimit,
  assertUploadLimit,
  getPlan,
  listPlans,
  resolvePlanId,
} from "../src/services/plans";
import { HttpError } from "../src/utils/http";

test("katalog paket memuat 4 paket dengan batas yang benar", () => {
  const plans = listPlans();
  assert.deepEqual(
    plans.map((plan) => plan.id),
    ["free", "starter", "growth", "pro"]
  );
  assert.equal(getPlan("free").maxCustomers, 500);
  assert.equal(getPlan("free").maxUploadsPerMonth, 1);
  assert.equal(getPlan("starter").maxUploadsPerMonth, null);
  assert.equal(getPlan("growth").maxCustomers, 10_000);
  assert.equal(getPlan("growth").recommended, true);
  assert.ok(getPlan("pro").maxCustomers >= 100_000);
});

test("paket tidak dikenal jatuh ke growth", () => {
  assert.equal(resolvePlanId("legacy"), "growth");
  assert.equal(resolvePlanId(null), "growth");
});

test("batas unggahan bulanan Free ditegakkan", () => {
  assert.doesNotThrow(() => assertUploadLimit("free", 0));
  assert.throws(
    () => assertUploadLimit("free", 1),
    (error: unknown) => {
      assert.ok(error instanceof HttpError);
      assert.equal(error.status, 403);
      assert.equal((error.details as { code?: string }).code, "PLAN_LIMIT");
      assert.equal(
        (error.details as { limitType?: string }).limitType,
        "uploads"
      );
      return true;
    }
  );
  assert.doesNotThrow(() => assertUploadLimit("growth", 999));
});

test("batas jumlah pelanggan dicek sebelum transaksi import", () => {
  assert.doesNotThrow(() => assertCustomerLimit("free", 500));
  assert.throws(
    () => assertCustomerLimit("free", 501),
    (error: unknown) => {
      assert.ok(error instanceof HttpError);
      assert.equal(error.status, 403);
      const details = error.details as {
        code?: string;
        limitType?: string;
        limit?: number;
        actual?: number;
      };
      assert.equal(details.code, "PLAN_LIMIT");
      assert.equal(details.limitType, "customers");
      assert.equal(details.limit, 500);
      assert.equal(details.actual, 501);
      return true;
    }
  );
});
