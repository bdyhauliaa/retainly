import { Router } from "express";
import { pool } from "../db/client";
import { asyncHandler, getAuth, requireAuth } from "../middleware";
import { buildRfmMatrix } from "../services/analytics/rfm";
import {
  buildCohorts,
  buildMonthlyRetention,
} from "../services/analytics/retention";
import { retentionQuerySchema } from "../utils/validation";

export const segmentRouter = Router();

segmentRouter.use(requireAuth);

segmentRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const workspaceId = getAuth(req).workspaceId;

    const result = await pool.query(
      `select
         segment,
         count(*)::int as customers,
         coalesce(sum(total_spend), 0)::float8 as revenue,
         coalesce(avg(clv_estimate), 0)::float8 as avg_clv,
         coalesce(avg(orders_count), 0)::float8 as avg_orders,
         coalesce(avg(days_since_last), 0)::float8 as avg_days_since
       from customers
       where workspace_id = $1
       group by segment
       order by revenue desc`,
      [workspaceId]
    );

    const totalCustomers = result.rows.reduce(
      (sum, row) => sum + Number(row.customers),
      0
    );
    const totalRevenue = result.rows.reduce(
      (sum, row) => sum + Number(row.revenue),
      0
    );

    res.json({
      items: result.rows.map((row) => ({
        segment: row.segment,
        customers: Number(row.customers),
        revenue: Number(row.revenue),
        avgClv: Number(row.avg_clv),
        avgOrders: Number(row.avg_orders),
        avgDaysSince: Number(row.avg_days_since),
        share: totalCustomers > 0 ? Number(row.customers) / totalCustomers : 0,
        revenueShare: totalRevenue > 0 ? Number(row.revenue) / totalRevenue : 0,
      })),
      totals: { customers: totalCustomers, revenue: totalRevenue },
    });
  })
);

segmentRouter.get(
  "/rfm-matrix",
  asyncHandler(async (req, res) => {
    const workspaceId = getAuth(req).workspaceId;

    const result = await pool.query(
      `select
         rfm_r as r,
         rfm_f as f,
         count(*)::int as customers,
         coalesce(sum(total_spend), 0)::float8 as revenue
       from customers
       where workspace_id = $1
         and rfm_r between 1 and 5
         and rfm_f between 1 and 5
       group by rfm_r, rfm_f`,
      [workspaceId]
    );

    res.json(
      buildRfmMatrix(
        result.rows.map((row) => ({
          r: Number(row.r),
          f: Number(row.f),
          customers: Number(row.customers),
          revenue: Number(row.revenue),
        }))
      )
    );
  })
);

segmentRouter.get(
  "/retention",
  asyncHandler(async (req, res) => {
    const workspaceId = getAuth(req).workspaceId;
    const { months } = retentionQuerySchema.parse(req.query);

    const customersResult = await pool.query(
      `select id, first_order_at, orders_count from customers where workspace_id = $1`,
      [workspaceId]
    );

    const ordersResult = await pool.query(
      `select customer_id, to_char(order_date, 'YYYY-MM') as month
       from orders
       where workspace_id = $1`,
      [workspaceId]
    );

    const firstOrderByCustomer = new Map<string, string>();
    let repeaters = 0;

    for (const row of customersResult.rows) {
      firstOrderByCustomer.set(row.id, row.first_order_at);
      if (Number(row.orders_count) >= 2) repeaters += 1;
    }

    const orderMonthsByCustomer = new Map<string, Set<string>>();
    let latestMonth = "";

    for (const row of ordersResult.rows) {
      const months = orderMonthsByCustomer.get(row.customer_id) ?? new Set();
      months.add(row.month);
      orderMonthsByCustomer.set(row.customer_id, months);
      if (row.month > latestMonth) latestMonth = row.month;
    }

    const cohorts = buildCohorts(
      firstOrderByCustomer,
      orderMonthsByCustomer,
      latestMonth || undefined
    );
    const monthlyRetention = buildMonthlyRetention(
      orderMonthsByCustomer,
      months
    );
    const totalCustomers = firstOrderByCustomer.size;

    res.json({
      repeatRate: totalCustomers > 0 ? repeaters / totalCustomers : 0,
      totalCustomers,
      periodMonths: months,
      cohorts,
      monthlyRetention,
    });
  })
);
