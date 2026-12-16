import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/client";
import { asyncHandler, getAuth, requireAuth } from "../middleware";
import { listPlans, resolvePlanId } from "../services/plans";
import { forbidden, notFound } from "../utils/http";

export const billingRouter = Router();

billingRouter.use(requireAuth);

type WorkspaceBillingRow = {
  owner_id: string;
  plan: string;
  plan_started_at: Date | string;
};

async function loadUsage(workspaceId: string) {
  const result = await pool.query<{
    customers: number;
    uploads_this_month: number;
  }>(
    `select
       (select count(*)::int from customers where workspace_id = $1) as customers,
       (select count(*)::int from uploads
         where workspace_id = $1
           and created_at >= date_trunc('month', now())) as uploads_this_month`,
    [workspaceId]
  );
  const row = result.rows[0];
  return {
    customers: row?.customers ?? 0,
    uploadsThisMonth: row?.uploads_this_month ?? 0,
  };
}

async function buildBillingPayload(
  workspace: WorkspaceBillingRow,
  workspaceId: string,
  userId: string
) {
  const usage = await loadUsage(workspaceId);
  const startedAt =
    workspace.plan_started_at instanceof Date
      ? workspace.plan_started_at.toISOString()
      : new Date(workspace.plan_started_at).toISOString();

  return {
    mode: "demo" as const,
    currentPlanId: resolvePlanId(workspace.plan),
    planStartedAt: startedAt,
    isOwner: workspace.owner_id === userId,
    plans: listPlans(),
    usage,
  };
}

const changePlanSchema = z
  .object({
    planId: z.enum(["free", "starter", "growth", "pro"], {
      errorMap: () => ({ message: "Paket tidak dikenal." }),
    }),
  })
  .strict();

billingRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const auth = getAuth(req);
    const result = await pool.query<WorkspaceBillingRow>(
      "select owner_id, plan, plan_started_at from workspaces where id = $1 limit 1",
      [auth.workspaceId]
    );
    const workspace = result.rows[0];

    if (!workspace) {
      throw notFound("Workspace tidak ditemukan.");
    }

    res.json(
      await buildBillingPayload(workspace, auth.workspaceId, auth.userId)
    );
  })
);

billingRouter.patch(
  "/plan",
  asyncHandler(async (req, res) => {
    const auth = getAuth(req);
    const body = changePlanSchema.parse(req.body);
    const client = await pool.connect();

    try {
      await client.query("begin");

      const result = await client.query<WorkspaceBillingRow>(
        "select owner_id, plan, plan_started_at from workspaces where id = $1 for update",
        [auth.workspaceId]
      );
      const workspace = result.rows[0];

      if (!workspace) {
        throw notFound("Workspace tidak ditemukan.");
      }
      if (workspace.owner_id !== auth.userId) {
        throw forbidden("Hanya owner workspace yang dapat mengubah paket.");
      }

      const updated = await client.query<WorkspaceBillingRow>(
        `update workspaces
         set plan = $1, plan_started_at = now()
         where id = $2
         returning owner_id, plan, plan_started_at`,
        [body.planId, auth.workspaceId]
      );

      await client.query("commit");

      res.json(
        await buildBillingPayload(
          updated.rows[0] ?? workspace,
          auth.workspaceId,
          auth.userId
        )
      );
    } catch (error) {
      await client.query("rollback").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  })
);
