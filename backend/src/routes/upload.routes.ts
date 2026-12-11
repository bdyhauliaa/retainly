import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";
import fs from "node:fs";
import path from "node:path";
import { db } from "../db/client";
import { uploads, workspaces } from "../db/schema";
import { asyncHandler, getAuth, requireAuth } from "../middleware";
import { uploadCsv } from "../middleware/upload";
import { importTransactions } from "../services/import.service";
import { badRequest, notFound } from "../utils/http";
import { uuidSchema } from "../utils/validation";

export const uploadRouter = Router();

uploadRouter.use(requireAuth);

const templatePath = () =>
  path.resolve(process.cwd(), "data", "samples", "template_transaksi.csv");

uploadRouter.get(
  "/template",
  asyncHandler(async (_req, res) => {
    const filePath = templatePath();

    if (!fs.existsSync(filePath)) {
      throw notFound("Template belum tersedia di server.");
    }

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="template_transaksi.csv"'
    );
    res.send("\uFEFF" + fs.readFileSync(filePath, "utf-8"));
  })
);

uploadRouter.post(
  "/",
  uploadCsv.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw badRequest("File CSV belum dipilih.");
    }

    const [workspace] = await db
      .select({ settings: workspaces.settings })
      .from(workspaces)
      .where(eq(workspaces.id, getAuth(req).workspaceId))
      .limit(1);

    if (!workspace) {
      throw notFound("Workspace tidak ditemukan.");
    }

    const summary = await importTransactions(
      getAuth(req).workspaceId,
      req.file.originalname,
      req.file.buffer,
      workspace.settings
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
      .where(
        and(
          eq(uploads.id, uploadId),
          eq(uploads.workspaceId, getAuth(req).workspaceId)
        )
      )
      .limit(1);

    if (!row) {
      throw notFound("Riwayat unggahan tidak ditemukan.");
    }

    res.json(row);
  })
);
