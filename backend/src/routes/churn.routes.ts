import { Router } from "express";
import { pool } from "../db/client";
import { asyncHandler, getAuth, requireAuth } from "../middleware";
import { notFound } from "../utils/http";
import { SEGMENT_VALUES } from "../utils/validation";

export const churnRouter = Router();

churnRouter.use(requireAuth);

const mapRiskCustomer = (row: Record<string, unknown>) => ({
  id: row.id,
  name: row.name,
  externalId: row.external_id,
  churnStatus: row.churn_status,
  daysSinceLast: Number(row.days_since_last),
  totalSpend: Number(row.total_spend),
  clvEstimate: Number(row.clv_estimate),
});

churnRouter.get(
  "/summary",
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

    const rawMultiplier = Number(workspace.settings?.churnMultiplier);
    const thresholdMultiplier =
      Number.isFinite(rawMultiplier) && rawMultiplier >= 1
        ? rawMultiplier
        : 2;

    const segment =
      typeof req.query.segment === "string" ? req.query.segment.trim() : "";
    const segmentFilter = (SEGMENT_VALUES as readonly string[]).includes(segment)
      ? segment
      : null;
    const filterSql = segmentFilter ? " and segment = $2" : "";
    const filterParams = segmentFilter
      ? [workspaceId, segmentFilter]
      : [workspaceId];

    const countsResult = await pool.query(
      `select churn_status, count(*)::int as customers
       from customers
       where workspace_id = $1${filterSql}
       group by churn_status`,
      filterParams
    );

    const countByStatus = new Map<string, number>(
      countsResult.rows.map((row) => [
        row.churn_status,
        Number(row.customers),
      ])
    );

    const active = countByStatus.get("active") ?? 0;
    const atRisk = countByStatus.get("at-risk") ?? 0;
    const churn = countByStatus.get("churn") ?? 0;
    const total = active + atRisk + churn;

    const riskQuery = (status: string) =>
      pool.query(
        `select
           id, name, external_id, churn_status, days_since_last,
           total_spend::float8 as total_spend,
           clv_estimate::float8 as clv_estimate
         from customers
         where workspace_id = $1 and churn_status = $2${
           segmentFilter ? " and segment = $3" : ""
         }
         order by total_spend desc
         limit 5`,
        segmentFilter
          ? [workspaceId, status, segmentFilter]
          : [workspaceId, status]
      );

    const [atRiskResult, churnResult] = await Promise.all([
      riskQuery("at-risk"),
      riskQuery("churn"),
    ]);

    const rate = (value: number) => (total > 0 ? value / total : 0);

    res.json({
      status: { active, atRisk, churn, total },
      rates: {
        atRisk: rate(atRisk),
        churn: rate(churn),
        risk: rate(atRisk + churn),
      },
      thresholdMultiplier,
      topAtRisk: atRiskResult.rows.map(mapRiskCustomer),
      topChurn: churnResult.rows.map(mapRiskCustomer),
    });
  })
);
