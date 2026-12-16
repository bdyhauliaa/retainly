import {
  pgTable,
  uuid,
  text,
  integer,
  bigint,
  date,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export type WorkspaceSettings = {
  churnMultiplier: number;
  clvMargin: number;
  clvLifespanMonths: number;
};

export const DEFAULT_SETTINGS: WorkspaceSettings = {
  churnMultiplier: 2,
  clvMargin: 0.3,
  clvLifespanMonths: 12,
};

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  settings: jsonb("settings")
    .$type<WorkspaceSettings>()
    .notNull()
    .default(DEFAULT_SETTINGS),
  plan: text("plan").notNull().default("growth"),
  planStartedAt: timestamp("plan_started_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const uploads = pgTable("uploads", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(),
  rowCount: integer("row_count").notNull().default(0),
  validCount: integer("valid_count").notNull().default(0),
  discardedCount: integer("discarded_count").notNull().default(0),
  status: text("status").notNull().default("processed"),
  errorSummary: jsonb("error_summary")
    .$type<{ row: number; reason: string }[]>()
    .notNull()
    .default([]),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    externalId: text("external_id").notNull(),
    name: text("name"),
    phone: text("phone"),
    firstOrderAt: date("first_order_at", { mode: "string" }).notNull(),
    lastOrderAt: date("last_order_at", { mode: "string" }).notNull(),
    ordersCount: integer("orders_count").notNull().default(0),
    totalSpend: bigint("total_spend", { mode: "number" }).notNull().default(0),
    avgOrderValue: bigint("avg_order_value", { mode: "number" })
      .notNull()
      .default(0),
    rfmR: integer("rfm_r").notNull().default(0),
    rfmF: integer("rfm_f").notNull().default(0),
    rfmM: integer("rfm_m").notNull().default(0),
    rfmScore: text("rfm_score").notNull().default("111"),
    segment: text("segment").notNull().default("Hibernating"),
    churnStatus: text("churn_status").notNull().default("active"),
    daysSinceLast: integer("days_since_last").notNull().default(0),
    clvHistorical: bigint("clv_historical", { mode: "number" })
      .notNull()
      .default(0),
    clvEstimate: bigint("clv_estimate", { mode: "number" }).notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    workspaceExternalIdx: uniqueIndex("customers_workspace_external_idx").on(
      table.workspaceId,
      table.externalId
    ),
    workspaceSegmentIdx: index("customers_workspace_segment_idx").on(
      table.workspaceId,
      table.segment
    ),
    workspaceChurnIdx: index("customers_workspace_churn_idx").on(
      table.workspaceId,
      table.churnStatus
    ),
  })
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    uploadId: uuid("upload_id").references(() => uploads.id, {
      onDelete: "set null",
    }),
    externalOrderId: text("external_order_id").notNull(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    orderDate: date("order_date", { mode: "string" }).notNull(),
    total: bigint("total", { mode: "number" }).notNull(),
    channel: text("channel"),
    status: text("status").notNull().default("completed"),
  },
  (table) => ({
    workspaceOrderIdx: uniqueIndex("orders_workspace_external_idx").on(
      table.workspaceId,
      table.externalOrderId
    ),
    workspaceCustomerIdx: index("orders_workspace_customer_idx").on(
      table.workspaceId,
      table.customerId
    ),
    workspaceDateIdx: index("orders_workspace_date_idx").on(
      table.workspaceId,
      table.orderDate
    ),
  })
);

export const recommendations = pgTable(
  "recommendations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    segment: text("segment").notNull(),
    title: text("title").notNull(),
    action: text("action").notNull(),
    channel: text("channel").notNull().default("WhatsApp"),
    template: text("template").notNull(),
    priority: integer("priority").notNull().default(3),
  },
  (table) => ({
    workspaceSegmentIdx: uniqueIndex("recommendations_workspace_segment_idx").on(
      table.workspaceId,
      table.segment
    ),
  })
);
