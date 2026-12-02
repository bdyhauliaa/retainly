import type { PoolClient } from "pg";
import type { WorkspaceSettings } from "../../db/schema";
import type { CustomerAggregate } from "../types";
import { assignChurn } from "./churn";
import { assignClv } from "./clv";
import { assignRfm } from "./rfm";

const BATCH_SIZE = 500;

interface CustomerRow {
  id: string;
  external_id: string;
  name: string | null;
  phone: string | null;
  first_order_at: string;
  last_order_at: string;
  orders_count: number;
  total_spend: number;
}

/**
 * Menghitung ulang RFM, churn, dan CLV dari agregat pelanggan yang sudah
 * tersimpan. Tidak membaca ulang orders; upload ulang tetap diperlukan jika
 * data transaksi berubah.
 */
export async function recomputeCustomerAnalytics(
  workspaceId: string,
  settings: WorkspaceSettings,
  client: PoolClient
): Promise<number> {
  const result = await client.query<CustomerRow>(
    `select
       id,
       external_id,
       name,
       phone,
       first_order_at::text as first_order_at,
       last_order_at::text as last_order_at,
       orders_count,
       total_spend::float8 as total_spend
     from customers
     where workspace_id = $1`,
    [workspaceId]
  );

  const rows = result.rows;
  if (rows.length === 0) return 0;

  const referenceDate = rows.reduce(
    (latest, row) =>
      row.last_order_at > latest ? row.last_order_at : latest,
    rows[0].last_order_at
  );

  const aggregates: CustomerAggregate[] = rows.map((row) => ({
    externalId: row.external_id,
    name: row.name ?? undefined,
    phone: row.phone ?? undefined,
    firstOrderAt: row.first_order_at,
    lastOrderAt: row.last_order_at,
    ordersCount: Number(row.orders_count),
    totalSpend: Number(row.total_spend),
  }));

  const scored = assignRfm(aggregates, referenceDate);
  const churned = assignChurn(
    scored,
    referenceDate,
    settings.churnMultiplier
  );
  const valued = assignClv(
    churned,
    settings.clvMargin,
    settings.clvLifespanMonths
  );

  const idByExternalId = new Map(
    rows.map((row) => [row.external_id, row.id])
  );

  for (let offset = 0; offset < valued.length; offset += BATCH_SIZE) {
    const batch = valued.slice(offset, offset + BATCH_SIZE);
    const values: unknown[] = [workspaceId];
    const placeholders = batch.map((profile) => {
      const id = idByExternalId.get(profile.externalId);
      if (!id) {
        throw new Error(
          `Pelanggan ${profile.externalId} tidak ditemukan saat recompute.`
        );
      }

      const base = values.length + 1;
      values.push(
        id,
        profile.rfmR,
        profile.rfmF,
        profile.rfmM,
        profile.rfmScore,
        profile.segment,
        profile.churnStatus,
        profile.daysSinceLast,
        profile.avgOrderValue,
        profile.clvHistorical,
        profile.clvEstimate
      );

      return `($${base}::uuid, $${base + 1}::int, $${base + 2}::int, $${base + 3}::int, $${base + 4}::text, $${base + 5}::text, $${base + 6}::text, $${base + 7}::int, $${base + 8}::bigint, $${base + 9}::bigint, $${base + 10}::bigint)`;
    });

    await client.query(
      `update customers as c set
         rfm_r = v.rfm_r,
         rfm_f = v.rfm_f,
         rfm_m = v.rfm_m,
         rfm_score = v.rfm_score,
         segment = v.segment,
         churn_status = v.churn_status,
         days_since_last = v.days_since_last,
         avg_order_value = v.avg_order_value,
         clv_historical = v.clv_historical,
         clv_estimate = v.clv_estimate,
         updated_at = now()
       from (values ${placeholders.join(", ")}) as v(
         id, rfm_r, rfm_f, rfm_m, rfm_score, segment, churn_status,
         days_since_last, avg_order_value, clv_historical, clv_estimate
       )
       where c.id = v.id and c.workspace_id = $1`,
      values
    );
  }

  return valued.length;
}
