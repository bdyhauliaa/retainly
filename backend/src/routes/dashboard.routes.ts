import { Router } from "express";
import { pool } from "../db/client";
import { asyncHandler, getAuth, requireAuth } from "../middleware";

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const workspaceId = getAuth(req).workspaceId;

    const kpiResult = await pool.query(
      `select
         count(*)::int as customers,
         count(*) filter (where orders_count >= 2)::int as repeaters,
         coalesce(sum(total_spend), 0)::float8 as revenue,
         count(*) filter (where churn_status = 'active')::int as active,
         count(*) filter (where churn_status = 'at-risk')::int as at_risk,
         count(*) filter (where churn_status = 'churn')::int as churn,
         coalesce(avg(clv_estimate), 0)::float8 as avg_clv,
         coalesce(avg(orders_count), 0)::float8 as avg_orders
       from customers
       where workspace_id = $1`,
      [workspaceId]
    );

    const revenueResult = await pool.query(
      `select
         to_char(order_date, 'YYYY-MM') as month,
         sum(total)::float8 as revenue,
         count(*)::int as orders
       from orders
       where workspace_id = $1
         and order_date >= coalesce(
           (select max(order_date) from orders where workspace_id = $1) - interval '12 months',
           '1970-01-01'::date
         )
       group by 1
       order by 1`,
      [workspaceId]
    );

    const segmentResult = await pool.query(
      `select
         segment,
         count(*)::int as customers,
         coalesce(sum(total_spend), 0)::float8 as revenue,
         coalesce(avg(clv_estimate), 0)::float8 as avg_clv
       from customers
       where workspace_id = $1
       group by segment
       order by revenue desc`,
      [workspaceId]
    );

    const atRiskResult = await pool.query(
      `select
         id, name, external_id, segment, days_since_last,
         total_spend::float8 as total_spend, clv_estimate::float8 as clv_estimate
       from customers
        where workspace_id = $1 and churn_status = 'at-risk'
        order by total_spend desc
        limit 8`,
      [workspaceId]
    );

    const kpi = kpiResult.rows[0] ?? {
      customers: 0,
      repeaters: 0,
      revenue: 0,
      active: 0,
      at_risk: 0,
      churn: 0,
      avg_clv: 0,
      avg_orders: 0,
    };

    res.json({
      kpi: {
        customers: kpi.customers,
        repeaters: kpi.repeaters,
        repeatRate: kpi.customers > 0 ? kpi.repeaters / kpi.customers : 0,
        revenue: kpi.revenue,
        atRisk: kpi.at_risk,
        churn: kpi.churn,
        avgClv: kpi.avg_clv,
        avgOrders: kpi.avg_orders,
      },
      churnStatus: {
        active: kpi.active,
        atRisk: kpi.at_risk,
        churn: kpi.churn,
      },
      revenueByMonth: revenueResult.rows.map((row) => ({
        month: row.month,
        revenue: Number(row.revenue),
        orders: Number(row.orders),
      })),
      segmentDistribution: segmentResult.rows.map((row) => ({
        segment: row.segment,
        customers: Number(row.customers),
        revenue: Number(row.revenue),
        avgClv: Number(row.avg_clv),
      })),
      topAtRisk: atRiskResult.rows.map((row) => ({
        id: row.id,
        name: row.name,
        externalId: row.external_id,
        segment: row.segment,
        daysSinceLast: Number(row.days_since_last),
        totalSpend: Number(row.total_spend),
        clvEstimate: Number(row.clv_estimate),
      })),
    });
  })
);
