import { Router } from "express";
import { pool } from "../db/client";
import { asyncHandler, getAuth, requireAuth } from "../middleware";
import { notFound } from "../utils/http";
import { paginationSchema, uuidSchema } from "../utils/validation";

export const customerRouter = Router();

customerRouter.use(requireAuth);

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
    const workspaceId = getAuth(req).workspaceId;
    const {
      page,
      pageSize,
      q: search,
      segment,
      status,
      sort,
    } = paginationSchema.parse({
      ...req.query,
      q: req.query.q || undefined,
      segment: req.query.segment || undefined,
      status: req.query.status || undefined,
    });

    const conditions = ["workspace_id = $1"];
    const params: unknown[] = [workspaceId];

    if (search) {
      params.push(`%${search.toLowerCase()}%`);
      conditions.push(
        `(lower(coalesce(name, '')) like $${params.length} or lower(external_id) like $${params.length})`
      );
    }

    if (segment) {
      params.push(segment);
      conditions.push(`segment = $${params.length}`);
    }

    if (status) {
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
    const workspaceId = getAuth(req).workspaceId;
    const customerId = uuidSchema.parse(req.params.id);

    const customerResult = await pool.query(
      `select * from customers where id = $1 and workspace_id = $2`,
      [customerId, workspaceId]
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
      [customerId, workspaceId]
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
