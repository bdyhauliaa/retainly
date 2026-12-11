import { z } from "zod";

export const SEGMENT_VALUES = [
  "Champions",
  "Loyal",
  "Potential",
  "New",
  "At Risk",
  "Hibernating",
] as const;

export const CHURN_STATUS_VALUES = ["active", "at-risk", "churn"] as const;

export const SORT_VALUES = ["spend", "recent", "name", "churn"] as const;

export const uuidSchema = z.string().uuid("ID tidak valid");

export const paginationSchema = z.object({
  page: z.coerce.number().int("page harus bilangan bulat").min(1).default(1),
  pageSize: z.coerce
    .number()
    .int("pageSize harus bilangan bulat")
    .min(5)
    .max(100)
    .default(20),
  q: z.string().trim().max(100, "Pencarian maksimal 100 karakter").default(""),
  segment: z.enum(SEGMENT_VALUES).optional(),
  status: z.enum(CHURN_STATUS_VALUES).optional(),
  sort: z.enum(SORT_VALUES).default("spend"),
});

export const retentionQuerySchema = z.object({
  months: z.coerce
    .number()
    .int("months harus bilangan bulat")
    .min(1)
    .max(36)
    .default(12),
});
