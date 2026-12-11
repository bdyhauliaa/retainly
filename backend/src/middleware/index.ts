import type { ErrorRequestHandler, Request, RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { ZodError } from "zod";
import { env } from "../config/env";
import type { AuthPayload } from "../types/auth";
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

/**
 * Mengambil data auth yang sudah dijamin oleh requireAuth.
 * Menghindari non-null assertion di setiap handler route.
 */
export const getAuth = (req: Request): AuthPayload => {
  if (!req.auth) {
    throw unauthorized();
  }
  return req.auth;
};

const sendError = (
  res: Parameters<ErrorRequestHandler>[2],
  status: number,
  message: string,
  details?: unknown
) => {
  res.status(status).json({
    error: message,
    ...(details !== undefined ? { details } : {}),
  });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    sendError(res, err.status, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    sendError(
      res,
      400,
      "Data permintaan tidak valid",
      err.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }))
    );
    return;
  }

  if (err && typeof err === "object") {
    const type = (err as { type?: string }).type;
    const code = (err as { code?: string }).code;

    if (type === "entity.parse.failed") {
      sendError(res, 400, "Format JSON tidak valid");
      return;
    }
    if (type === "entity.too.large") {
      sendError(res, 413, "Payload terlalu besar");
      return;
    }
    if (code === "LIMIT_FILE_SIZE") {
      sendError(res, 413, "Ukuran file maksimal 20 MB");
      return;
    }
    if (code === "LIMIT_UNEXPECTED_FILE") {
      sendError(res, 400, "Field file tidak sesuai. Gunakan field 'file'.");
      return;
    }
    if (code === "22P02") {
      sendError(res, 400, "Format ID tidak valid");
      return;
    }
    if (code === "23505") {
      sendError(res, 409, "Data sudah ada. Gunakan nilai lain.");
      return;
    }
    if (code === "23503") {
      sendError(res, 400, "Referensi data tidak valid");
      return;
    }
    if (code === "23514") {
      sendError(res, 400, "Nilai melanggar aturan data");
      return;
    }
  }

  console.error(err);
  sendError(res, 500, "Terjadi kesalahan di server");
};

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Endpoint tidak ditemukan" });
};
