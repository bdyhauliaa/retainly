import { Router } from "express";
import { eq } from "drizzle-orm";
import { pool } from "../db/client";
import { db } from "../db/client";
import { recommendations } from "../db/schema";
import { asyncHandler, getAuth, requireAuth } from "../middleware";
import {
  CHURN_RECOMMENDATIONS,
  recommendationForCustomer,
  renderTemplate,
  type RecommendationContent,
} from "../services/recommendation";
import { toCsv } from "../utils/format";
import { badRequest } from "../utils/http";
import { SEGMENT_VALUES } from "../utils/validation";

export const recommendationRouter = Router();

recommendationRouter.use(requireAuth);

const SEGMENT_SET = new Set<string>(SEGMENT_VALUES);

recommendationRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const workspaceId = getAuth(req).workspaceId;
    const rows = await db
      .select()
      .from(recommendations)
      .where(eq(recommendations.workspaceId, workspaceId));

    const [counts, churnCounts] = await Promise.all([
      pool.query(
        `select segment, count(*)::int as customers
         from customers
         where workspace_id = $1
         group by segment`,
        [workspaceId]
      ),
      pool.query(
        `select churn_status, count(*)::int as customers
         from customers
         where workspace_id = $1
         group by churn_status`,
        [workspaceId]
      ),
    ]);

    const countBySegment = new Map(
      counts.rows.map((row) => [row.segment, Number(row.customers)])
    );
    const countByStatus = new Map(
      churnCounts.rows.map((row) => [
        row.churn_status,
        Number(row.customers),
      ])
    );

    const churnRules = (
      Object.entries(CHURN_RECOMMENDATIONS) as [
        "at-risk" | "churn",
        RecommendationContent,
      ][]
    ).map(([status, rule]) => ({
      status,
      ...rule,
      customers: countByStatus.get(status) ?? 0,
    }));

    res.json({
      items: rows
        .sort((a, b) => a.priority - b.priority)
        .map((row) => ({
          id: row.id,
          segment: row.segment,
          title: row.title,
          action: row.action,
          channel: row.channel,
          template: row.template,
          priority: row.priority,
          customers: countBySegment.get(row.segment) ?? 0,
        })),
      churnRules,
    });
  })
);

recommendationRouter.get(
  "/export",
  asyncHandler(async (req, res) => {
    const workspaceId = getAuth(req).workspaceId;
    const segment = String(req.query.segment ?? "").trim();

    if (!segment) {
      throw badRequest("Pilih segmen yang akan diekspor.");
    }

    if (!SEGMENT_SET.has(segment)) {
      throw badRequest(
        `Segmen tidak valid. Pilih salah satu: ${SEGMENT_VALUES.join(", ")}.`
      );
    }

    const result = await pool.query(
      `select
         c.external_id, c.name, c.phone, c.segment, c.churn_status,
         c.days_since_last, c.total_spend::float8 as total_spend,
         r.title, r.action, r.channel, r.template, r.priority
       from customers c
       left join recommendations r
         on r.workspace_id = c.workspace_id and r.segment = c.segment
       where c.workspace_id = $1 and c.segment = $2
       order by c.total_spend desc
       limit 5000`,
      [workspaceId, segment]
    );

    const rows = result.rows.map((row) => {
      const segmentRule: RecommendationContent | undefined = row.template
        ? {
            title: row.title ?? "Rekomendasi segmen",
            action: row.action ?? "",
            channel: row.channel ?? "WhatsApp",
            template: row.template,
            priority: Number(row.priority ?? 3),
          }
        : undefined;

      const selected = recommendationForCustomer(
        segmentRule,
        row.churn_status
      );

      return [
        row.external_id,
        row.name ?? "",
        row.phone ?? "",
        row.segment,
        row.churn_status,
        Number(row.days_since_last),
        Number(row.total_spend),
        renderTemplate(selected.template, {
          name: row.name,
          segment: row.segment,
        }),
      ];
    });

    const csv = toCsv(
      [
        "customer_id",
        "nama",
        "no_whatsapp",
        "segmen",
        "status_churn",
        "hari_sejak_order_terakhir",
        "total_belanja",
        "pesan",
      ],
      rows
    );

    const safeSegment = segment.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="retainly-${safeSegment}.csv"`
    );
    res.send("\uFEFF" + csv);
  })
);
