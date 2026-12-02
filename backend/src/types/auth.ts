import type { Request } from "express";

export type AuthPayload = {
  userId: string;
  workspaceId: string;
  email: string;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

export type AuthedRequest = Request & { auth: AuthPayload };
