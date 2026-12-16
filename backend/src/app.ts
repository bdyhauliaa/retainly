import cors from "cors";
import express from "express";
import path from "node:path";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware";
import { authRouter } from "./routes/auth.routes";
import { billingRouter } from "./routes/billing.routes";
import { churnRouter } from "./routes/churn.routes";
import { clvRouter } from "./routes/clv.routes";
import { customerRouter } from "./routes/customer.routes";
import { dashboardRouter } from "./routes/dashboard.routes";
import { recommendationRouter } from "./routes/recommendation.routes";
import { segmentRouter } from "./routes/segment.routes";
import { settingsRouter } from "./routes/settings.routes";
import { uploadRouter } from "./routes/upload.routes";

export const app = express();

app.use(
  cors({
    origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "retainly-api" });
});

app.use("/api/auth", authRouter);
app.use("/api/uploads", uploadRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/customers", customerRouter);
app.use("/api/segments", segmentRouter);
app.use("/api/churn", churnRouter);
app.use("/api/clv", clvRouter);
app.use("/api/recommendations", recommendationRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/billing", billingRouter);

if (env.NODE_ENV === "production") {
  const frontendDir = path.resolve(process.cwd(), "public");

  app.use(express.static(frontendDir));

  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(frontendDir, "index.html"));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);
