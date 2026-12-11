import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/client";
import {
  DEFAULT_SETTINGS,
  type WorkspaceSettings,
} from "../db/schema";
import { asyncHandler, getAuth, requireAuth } from "../middleware";
import { recomputeCustomerAnalytics } from "../services/analytics/recompute";
import { forbidden, notFound } from "../utils/http";

export const settingsRouter = Router();

settingsRouter.use(requireAuth);

const settingsSchema = z
  .object({
    churnMultiplier: z
      .number()
      .min(1, "churnMultiplier minimal 1")
      .max(10, "churnMultiplier maksimal 10")
      .optional(),
    clvMargin: z
      .number()
      .min(0, "clvMargin minimal 0")
      .max(1, "clvMargin maksimal 1")
      .optional(),
    clvLifespanMonths: z
      .number()
      .int("clvLifespanMonths harus bilangan bulat")
      .min(1, "clvLifespanMonths minimal 1")
      .max(60, "clvLifespanMonths maksimal 60")
      .optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Minimal satu field settings harus diisi",
  });

const mergeSettings = (
  settings: Partial<WorkspaceSettings> | null | undefined
): WorkspaceSettings => ({
  ...DEFAULT_SETTINGS,
  ...(settings ?? {}),
});

settingsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const [workspace] = (
      await pool.query(
        "select owner_id, settings from workspaces where id = $1 limit 1",
        [getAuth(req).workspaceId]
      )
    ).rows;

    if (!workspace) {
      throw notFound("Workspace tidak ditemukan.");
    }
    if (workspace.owner_id !== getAuth(req).userId) {
      throw forbidden("Hanya owner workspace yang dapat melihat settings.");
    }

    res.json({ settings: mergeSettings(workspace.settings) });
  })
);

settingsRouter.patch(
  "/",
  asyncHandler(async (req, res) => {
    const patch = settingsSchema.parse(req.body);
    const client = await pool.connect();

    try {
      await client.query("begin");

      const [workspace] = (
        await client.query(
          "select owner_id, settings from workspaces where id = $1 for update",
          [getAuth(req).workspaceId]
        )
      ).rows;

      if (!workspace) {
        throw notFound("Workspace tidak ditemukan.");
      }
      if (workspace.owner_id !== getAuth(req).userId) {
        throw forbidden("Hanya owner workspace yang dapat mengubah settings.");
      }

      const settings = {
        ...mergeSettings(workspace.settings),
        ...patch,
      };

      await client.query(
        "update workspaces set settings = $1::jsonb where id = $2",
        [JSON.stringify(settings), getAuth(req).workspaceId]
      );

      const recomputedCustomers = await recomputeCustomerAnalytics(
        getAuth(req).workspaceId,
        settings,
        client
      );

      await client.query("commit");

      res.json({ settings, recomputedCustomers });
    } catch (error) {
      await client.query("rollback").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  })
);
