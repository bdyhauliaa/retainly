import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z
    .string()
    .default("postgresql://retainly:retainly@localhost:5434/retainly"),
  JWT_SECRET: z.string().default("retainly-dev-secret-change-me"),
  PORT: z.coerce.number().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  UPLOAD_DIR: z.string().default("./data/uploads"),
});

export const env = envSchema.parse(process.env);

if (
  env.NODE_ENV === "production" &&
  env.JWT_SECRET === "retainly-dev-secret-change-me"
) {
  throw new Error(
    "JWT_SECRET wajib diubah sebelum menjalankan aplikasi di production."
  );
}
