import type { ErrorRequestHandler, Request, RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { HttpError, unauthorized } from "../utils/http";

export const asyncHandler =
  (handler: RequestHandler): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };

export const requireAuth: RequestHandler = (
  req: Request,
  _res,
  next
) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return next(unauthorized());
  }

  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET) as {
      sub: string;
      workspaceId: string;
      email: string;
    };

    req.auth = {
      userId: payload.sub,
      workspaceId: payload.workspaceId,
      email: payload.email,
    };
    next();
  } catch {
    next(unauthorized("Sesi sudah berakhir, silakan login ulang"));
  }
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
    return;
  }

  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code?: string }).code;
    if (code === "LIMIT_FILE_SIZE") {
      res.status(413).json({ error: "Ukuran file maksimal 20 MB" });
      return;
    }
    if (code === "23505") {
      res.status(409).json({ error: "Data sudah ada. Gunakan nilai lain." });
      return;
    }
  }

  console.error(err);
  res.status(500).json({ error: "Terjadi kesalahan di server" });
};

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Endpoint tidak ditemukan" });
};
