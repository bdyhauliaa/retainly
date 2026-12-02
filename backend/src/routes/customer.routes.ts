import { Router } from "express";
import { pool } from "../db/client";
import { asyncHandler, requireAuth } from "../middleware";
import { notFound } from "../utils/http";

export const customerRouter = Router();

customerRouter.use(requireAuth);

const SEGMENTS = [
  "Champions",
  "Loyal",
  "Potential",
  "At Risk",
  "Hibernating",
];

const CHURN_STATUSES = ["active", "at-risk", "churn"];

const mapCustomer = (row: Record<string, unknown>) => ({
  id: row.id,
  externalId: row.external_id,
  name: row.name,
  phone: row.phone,
  firstOrderAt: row.first_order_at,
  lastOrderAt: row.last_order_at,
  ordersCount: Number(row.orders_count),
  totalSpend: Number(row.total_spend),
  avgOrderValue: Number(row.avg_order_value),
  rfmR: Number(row.rfm_r),
  rfmF: Number(row.rfm_f),
  rfmM: Number(row.rfm_m),
  rfmScore: row.rfm_score,
  segment: row.segment,
  churnStatus: row.churn_status,
  daysSinceLast: Number(row.days_since_last),
  clvHistorical: Number(row.clv_historical),
  clvEstimate: Number(row.clv_estimate),
});

customerRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const workspaceId = req.auth!.workspaceId;
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(5, Number(req.query.pageSize) || 20));
    const search = String(req.query.q ?? "").trim();
    const segment = String(req.query.segment ?? "").trim();
    const status = String(req.query.status ?? "").trim();
    const sort = String(req.query.sort ?? "spend").trim();

    const conditions = ["workspace_id = $1"];
    const params: unknown[] = [workspaceId];

    if (search) {
      params.push(`%${search.toLowerCase()}%`);
      conditions.push(
        `(lower(coalesce(name, '')) like $${params.length} or lower(external_id) like $${params.length})`
      );
    }

    if (SEGMENTS.includes(segment)) {
      params.push(segment);
      conditions.push(`segment = $${params.length}`);
    }

    if (CHURN_STATUSES.includes(status)) {
      params.push(status);
      conditions.push(`churn_status = $${params.length}`);
    }

    const orderBy =
      sort === "recent"
        ? "last_order_at desc"
        : sort === "name"
          ? "name asc nulls last"
          : sort === "churn"
            ? "days_since_last desc"
            : "total_spend desc";

    const countResult = await pool.query(
      `select count(*)::int as total from customers where ${conditions.join(" and ")}`,
      params
    );

    const offset = (page - 1) * pageSize;
    const listParams = [...params, pageSize, offset];

    const listResult = await pool.query(
      `select * from customers
       where ${conditions.join(" and ")}
       order by ${orderBy}
       limit $${listParams.length - 1} offset $${listParams.length}`,
      listParams
    );

    res.json({
      items: listResult.rows.map(mapCustomer),
      total: countResult.rows[0]?.total ?? 0,
      page,
      pageSize,
    });
  })
);

customerRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const workspaceId = req.auth!.workspaceId;

    const customerResult = await pool.query(
      `select * from customers where id = $1 and workspace_id = $2`,
      [req.params.id, workspaceId]
    );

    if (customerResult.rows.length === 0) {
      throw notFound("Pelanggan tidak ditemukan.");
    }

    const ordersResult = await pool.query(
      `select external_order_id, order_date, total::float8 as total, channel, status
       from orders
       where customer_id = $1 and workspace_id = $2
       order by order_date desc
       limit 50`,
      [req.params.id, workspaceId]
    );

    const customer = mapCustomer(customerResult.rows[0]);

    res.json({
      ...customer,
      orders: ordersResult.rows.map((row) => ({
        orderId: row.external_order_id,
        orderDate: row.order_date,
        total: Number(row.total),
        channel: row.channel,
        status: row.status,
      })),
    });
  })
);
