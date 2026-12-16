import bcrypt from "bcryptjs";
import { Router } from "express";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env";
import { db } from "../db/client";
import { DEFAULT_SETTINGS, recommendations, users, workspaces } from "../db/schema";
import { asyncHandler, getAuth, requireAuth } from "../middleware";
import { RECOMMENDATION_RULES } from "../services/recommendation";
import { badRequest, unauthorized } from "../utils/http";

export const authRouter = Router();

const registerSchema = z.object({
  workspaceName: z.string().trim().min(2, "Nama toko minimal 2 karakter"),
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

const signToken = (userId: string, workspaceId: string, email: string) =>
  jwt.sign({ sub: userId, workspaceId, email }, env.JWT_SECRET, {
    expiresIn: "7d",
  });

authRouter.post(
  "/register",
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, body.email.toLowerCase()))
      .limit(1);

    if (existing.length > 0) {
      throw badRequest("Email sudah terdaftar. Silakan login.");
    }

    const passwordHash = await bcrypt.hash(body.password, 10);

    const result = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ email: body.email.toLowerCase(), passwordHash })
        .returning({ id: users.id, email: users.email });

      const [workspace] = await tx
        .insert(workspaces)
        .values({
          name: body.workspaceName,
          ownerId: user.id,
          settings: DEFAULT_SETTINGS,
          plan: "free",
        })
        .returning({
          id: workspaces.id,
          name: workspaces.name,
          plan: workspaces.plan,
        });

      await tx.insert(recommendations).values(
        RECOMMENDATION_RULES.map((rule) => ({
          workspaceId: workspace.id,
          segment: rule.segment,
          title: rule.title,
          action: rule.action,
          channel: rule.channel,
          template: rule.template,
          priority: rule.priority,
        }))
      );

      return { user, workspace };
    });

    res.status(201).json({
      token: signToken(result.user.id, result.workspace.id, result.user.email),
      user: result.user,
      workspace: result.workspace,
    });
  })
);

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, body.email.toLowerCase()))
      .limit(1);

    if (!user) {
      throw unauthorized("Email atau password salah");
    }

    const passwordMatches = await bcrypt.compare(body.password, user.passwordHash);

    if (!passwordMatches) {
      throw unauthorized("Email atau password salah");
    }

    const [workspace] = await db
      .select({ id: workspaces.id, name: workspaces.name, plan: workspaces.plan })
      .from(workspaces)
      .where(eq(workspaces.ownerId, user.id))
      .limit(1);

    if (!workspace) {
      throw badRequest("Workspace tidak ditemukan untuk akun ini.");
    }

    res.json({
      token: signToken(user.id, workspace.id, user.email),
      user: { id: user.id, email: user.email },
      workspace,
    });
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const [user] = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.id, getAuth(req).userId))
      .limit(1);

    const [workspace] = await db
      .select({ id: workspaces.id, name: workspaces.name, plan: workspaces.plan })
      .from(workspaces)
      .where(eq(workspaces.id, getAuth(req).workspaceId))
      .limit(1);

    if (!user || !workspace) {
      throw unauthorized();
    }

    res.json({ user, workspace });
  })
);
