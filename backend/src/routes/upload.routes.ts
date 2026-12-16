import { Router, type RequestHandler } from "express";
import { desc, eq, sql } from "drizzle-orm";
import fs from "node:fs";
import path from "node:path";
import { db } from "../db/client";
import { uploads, workspaces } from "../db/schema";
import { asyncHandler, getAuth, requireAuth } from "../middleware";
import { uploadCsv } from "../middleware/upload";
import { importTransactions } from "../services/import.service";
import { assertUploadLimit, resolvePlanId } from "../services/plans";
import { badRequest, notFound } from "../utils/http";
import { uuidSchema } from "../utils/validation";

export const uploadRouter = Router();

uploadRouter.use(requireAuth);

const templatePath = () =>
  path.resolve(process.cwd(), "data", "samples", "template_transaksi.csv");

const samplePath = () =>
  path.resolve(process.cwd(), "data", "samples", "sample_retainly.csv");

const sendCsv = (res: Parameters<RequestHandler>[1], filePath: string, filename: string) => {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${filename}"`
  );
  res.send("\uFEFF" + fs.readFileSync(filePath, "utf-8"));
};

uploadRouter.get(
  "/template",
  asyncHandler(async (_req, res) => {
    const filePath = templatePath();

    if (!fs.existsSync(filePath)) {
      throw notFound("Template belum tersedia di server.");
    }

    sendCsv(res, filePath, "template_transaksi.csv");
  })
);

uploadRouter.get(
  "/sample",
  asyncHandler(async (_req, res) => {
    const filePath = samplePath();

    if (!fs.existsSync(filePath)) {
      throw notFound("Contoh CSV belum tersedia di server.");
    }

    sendCsv(res, filePath, "sample_retainly.csv");
  })
);

uploadRouter.post(
  "/",
  uploadCsv.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw badRequest("File CSV belum dipilih.");
    }

    const workspaceId = getAuth(req).workspaceId;
    const [workspace] = await db
      .select({ settings: workspaces.settings, plan: workspaces.plan })
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId))
      .limit(1);

    if (!workspace) {
      throw notFound("Workspace tidak ditemukan.");
    }

    const planId = resolvePlanId(workspace.plan);
    const [uploadCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(uploads)
      .where(
        sql`${uploads.workspaceId} = ${workspaceId} and ${uploads.createdAt} >= date_trunc('month', now())`
      );

    assertUploadLimit(planId, uploadCount?.count ?? 0);

    const summary = await importTransactions(
      workspaceId,
      req.file.originalname,
      req.file.buffer,
      workspace.settings,
      planId
    );

    res.status(201).json(summary);
  })
);

uploadRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const rows = await db
      .select()
      .from(uploads)
      .where(eq(uploads.workspaceId, getAuth(req).workspaceId))
      .orderBy(desc(uploads.createdAt))
      .limit(20);

    res.json({ items: rows });
  })
);

uploadRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const uploadId = uuidSchema.parse(req.params.id);
    const [row] = await db
      .select()
      .from(uploads)
      .where(eq(uploads.id, uploadId))
      .limit(1);

    if (!row || row.workspaceId !== getAuth(req).workspaceId) {
      throw notFound("Riwayat unggahan tidak ditemukan.");
    }

    res.json(row);
  })
);
