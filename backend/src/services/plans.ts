import { forbidden } from "../utils/http";

export type PlanId = "free" | "starter" | "growth" | "pro";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  price: number;
  tagline: string;
  maxCustomers: number;
  maxUploadsPerMonth: number | null;
  features: string[];
  recommended: boolean;
}

export const PLAN_IDS: PlanId[] = ["free", "starter", "growth", "pro"];
export const DEFAULT_PLAN_ID: PlanId = "growth";

export const PLANS: PlanDefinition[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    tagline: "Untuk mulai merapikan data pelanggan.",
    maxCustomers: 500,
    maxUploadsPerMonth: 1,
    features: [
      "Analitik RFM dasar",
      "Hingga 500 pelanggan",
      "1 unggahan CSV per bulan",
      "Ringkasan dashboard",
    ],
    recommended: false,
  },
  {
    id: "starter",
    name: "Starter",
    price: 299_000,
    tagline: "Untuk toko yang mulai rutin retensi.",
    maxCustomers: 2_000,
    maxUploadsPerMonth: null,
    features: [
      "Semua fitur Free",
      "Analitik RFM + status churn",
      "Hingga 2.000 pelanggan",
      "Unggah CSV tanpa batas",
      "Ekspor dasar",
    ],
    recommended: false,
  },
  {
    id: "growth",
    name: "Growth",
    price: 699_000,
    tagline: "Untuk seller yang ingin menumbuhkan repeat order.",
    maxCustomers: 10_000,
    maxUploadsPerMonth: null,
    features: [
      "Semua fitur Starter",
      "Estimasi CLV pelanggan",
      "Rekomendasi kampanye retensi",
      "Ekspor kampanye CSV",
      "Hingga 10.000 pelanggan",
    ],
    recommended: true,
  },
  {
    id: "pro",
    name: "Pro",
    price: 1_490_000,
    tagline: "Untuk brand multi-toko dan tim yang tumbuh.",
    maxCustomers: 100_000,
    maxUploadsPerMonth: null,
    features: [
      "Semua fitur Growth",
      "Hingga 100.000 pelanggan",
      "Unggah CSV tanpa batas",
      "Multi-toko (roadmap)",
      "Akses API & onboarding tim (roadmap)",
    ],
    recommended: false,
  },
];

export const isPlanId = (value: unknown): value is PlanId =>
  typeof value === "string" && PLAN_IDS.includes(value as PlanId);

export function resolvePlanId(value: string | null | undefined): PlanId {
  return isPlanId(value) ? value : DEFAULT_PLAN_ID;
}

export function getPlan(planId: string | null | undefined): PlanDefinition {
  const id = resolvePlanId(planId);
  return PLANS.find((plan) => plan.id === id) ?? PLANS[2];
}

export function listPlans(): PlanDefinition[] {
  return PLANS;
}

export const planLimitError = (
  message: string,
  details: {
    limitType: "uploads" | "customers";
    plan: PlanId;
    limit: number;
    actual: number;
  }
) => forbidden(message, { code: "PLAN_LIMIT", ...details });

export function assertUploadLimit(planId: string, uploadsThisMonth: number) {
  const plan = getPlan(planId);
  if (
    plan.maxUploadsPerMonth !== null &&
    uploadsThisMonth >= plan.maxUploadsPerMonth
  ) {
    throw planLimitError(
      `Batas unggahan bulanan paket ${plan.name} sudah tercapai (${plan.maxUploadsPerMonth} unggahan per bulan). Aktifkan paket lebih tinggi di halaman Paket & Harga.`,
      {
        limitType: "uploads",
        plan: plan.id,
        limit: plan.maxUploadsPerMonth,
        actual: uploadsThisMonth,
      }
    );
  }
}

export function assertCustomerLimit(planId: string, customerCount: number) {
  const plan = getPlan(planId);
  if (customerCount > plan.maxCustomers) {
    throw planLimitError(
      `Jumlah pelanggan (${customerCount.toLocaleString("id-ID")}) melebihi batas paket ${plan.name} (${plan.maxCustomers.toLocaleString("id-ID")} pelanggan). Aktifkan paket lebih tinggi di halaman Paket & Harga.`,
      {
        limitType: "customers",
        plan: plan.id,
        limit: plan.maxCustomers,
        actual: customerCount,
      }
    );
  }
}
