import { Router } from "express";
import { pool } from "../db/client";
import { asyncHandler, getAuth, requireAuth } from "../middleware";
import { MIN_OBSERVATION_MONTHS } from "../services/analytics/clv";
import { notFound } from "../utils/http";
import {
  CHURN_STATUS_VALUES,
  SEGMENT_VALUES,
} from "../utils/validation";

export const clvRouter = Router();

clvRouter.use(requireAuth);

const BUCKETS = [
  { label: "< Rp250rb", min: 0, max: 250_000 },
  { label: "Rp250rb – 500rb", min: 250_000, max: 500_000 },
  { label: "Rp500rb – 1jt", min: 500_000, max: 1_000_000 },
  { label: "Rp1jt – 2,5jt", min: 1_000_000, max: 2_500_000 },
  { label: "Rp2,5jt – 5jt", min: 2_500_000, max: 5_000_000 },
  { label: "> Rp5jt", min: 5_000_000, max: Number.POSITIVE_INFINITY },
];

clvRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const workspaceId = getAuth(req).workspaceId;

    const [workspace] = (
      await pool.query(
        "select settings from workspaces where id = $1 limit 1",
        [workspaceId]
      )
    ).rows;

    if (!workspace) {
      throw notFound("Workspace tidak ditemukan.");
    }

    const rawMargin = Number(workspace.settings?.clvMargin);
    const rawLifespan = Number(workspace.settings?.clvLifespanMonths);
    const margin =
      Number.isFinite(rawMargin) && rawMargin >= 0 ? rawMargin : 0.3;
    const lifespanMonths =
      Number.isFinite(rawLifespan) && rawLifespan > 0 ? rawLifespan : 12;

    const conditions = ["workspace_id = $1"];
    const params: unknown[] = [workspaceId];
    const segment =
      typeof req.query.segment === "string" ? req.query.segment.trim() : "";
    const status =
      typeof req.query.status === "string" ? req.query.status.trim() : "";

    if ((SEGMENT_VALUES as readonly string[]).includes(segment)) {
      params.push(segment);
      conditions.push(`segment = $${params.length}`);
    }
    if ((CHURN_STATUS_VALUES as readonly string[]).includes(status)) {
      params.push(status);
      conditions.push(`churn_status = $${params.length}`);
    }

    const result = await pool.query(
      `select
         id, name, external_id, segment, churn_status, orders_count,
         total_spend::float8 as total_spend,
         clv_estimate::float8 as clv_estimate
       from customers
       where ${conditions.join(" and ")}
       order by clv_estimate desc`,
      params
    );

    const values = result.rows.map((row) => Number(row.clv_estimate));
    const sorted = [...values].sort((a, b) => a - b);
    const median =
      sorted.length === 0
        ? 0
        : sorted.length % 2 === 0
          ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
          : sorted[Math.floor(sorted.length / 2)];

    const buckets = BUCKETS.map((bucket) => ({
      label: bucket.label,
      count: values.filter(
        (value) => value >= bucket.min && value < bucket.max
      ).length,
    }));

    const average =
      values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;

    res.json({
      average,
      median,
      total: result.rows.length,
      buckets,
      assumptions: {
        margin,
        lifespanMonths,
        minObservationMonths: MIN_OBSERVATION_MONTHS,
      },
      top: result.rows.slice(0, 10).map((row) => ({
        id: row.id,
        name: row.name,
        externalId: row.external_id,
        segment: row.segment,
        churnStatus: row.churn_status,
        ordersCount: Number(row.orders_count),
        totalSpend: Number(row.total_spend),
        clvEstimate: Number(row.clv_estimate),
      })),
    });
  })
);
