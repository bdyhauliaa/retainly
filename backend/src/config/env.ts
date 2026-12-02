import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .default("postgresql://retainly:retainly@localhost:5434/retainly"),
  JWT_SECRET: z.string().default("retainly-dev-secret-change-me"),
  PORT: z.coerce.number().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  UPLOAD_DIR: z.string().default("./data/uploads"),
});

export const env = envSchema.parse(process.env);
