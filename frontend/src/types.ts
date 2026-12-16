export interface Workspace {
  id: string;
  name: string;
  plan: string;
}

export interface User {
  id: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  workspace: Workspace;
}

export interface DashboardSummary {
  kpi: {
    customers: number;
    repeaters: number;
    repeatRate: number;
    revenue: number;
    atRisk: number;
    churn: number;
    avgClv: number;
    avgOrders: number;
  };
  churnStatus: { active: number; atRisk: number; churn: number };
  revenueByMonth: { month: string; revenue: number; orders: number }[];
  segmentDistribution: {
    segment: string;
    customers: number;
    revenue: number;
    avgClv: number;
  }[];
  topAtRisk: {
    id: string;
    name: string | null;
    externalId: string;
    segment: string;
    daysSinceLast: number;
    totalSpend: number;
    clvEstimate: number;
  }[];
}

export interface Customer {
  id: string;
  externalId: string;
  name: string | null;
  phone: string | null;
  firstOrderAt: string;
  lastOrderAt: string;
  ordersCount: number;
  totalSpend: number;
  avgOrderValue: number;
  rfmR: number;
  rfmF: number;
  rfmM: number;
  rfmScore: string;
  segment: string;
  churnStatus: "active" | "at-risk" | "churn";
  daysSinceLast: number;
  clvHistorical: number;
  clvEstimate: number;
}

export interface CustomerList {
  items: Customer[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CustomerDetail extends Customer {
  orders: {
    orderId: string;
    orderDate: string;
    total: number;
    channel: string | null;
    status: string;
  }[];
}
export interface SegmentRow {
  segment: string;
  customers: number;
  revenue: number;
  avgClv: number;
  avgOrders: number;
  avgDaysSince: number;
  share: number;
  revenueShare: number;
}

export interface SegmentsResponse {
  items: SegmentRow[];
  totals: { customers: number; revenue: number };
}

export interface MonthlyRetentionRow {
  month: string;
  eligible: number;
  retained: number;
  rate: number;
}

export interface RetentionResponse {
  repeatRate: number;
  totalCustomers: number;
  periodMonths: number;
  cohorts: {
    cohort: string;
    size: number;
    months: { offset: number; retained: number; rate: number }[];
  }[];
  monthlyRetention: MonthlyRetentionRow[];
}

export interface RfmMatrixCell {
  r: number;
  f: number;
  customers: number;
  revenue: number;
}

export interface RfmMatrix {
  cells: RfmMatrixCell[];
  totals: { customers: number; revenue: number };
}

export interface ClvAssumptions {
  margin: number;
  lifespanMonths: number;
  minObservationMonths: number;
}

export interface ClvResponse {
  average: number;
  median: number;
  total: number;
  buckets: { label: string; count: number }[];
  assumptions: ClvAssumptions;
  top: {
    id: string;
    name: string | null;
    externalId: string;
    segment: string;
    churnStatus: string;
    ordersCount: number;
    totalSpend: number;
    clvEstimate: number;
  }[];
}

export interface Recommendation {
  id: string;
  segment: string;
  title: string;
  action: string;
  channel: string;
  template: string;
  priority: number;
  customers: number;
}

export interface ChurnRecommendationRule {
  status: "at-risk" | "churn";
  title: string;
  action: string;
  channel: string;
  template: string;
  customers: number;
}

export interface RecommendationsResponse {
  items: Recommendation[];
  churnRules: ChurnRecommendationRule[];
}

export interface ChurnRiskCustomer {
  id: string;
  name: string | null;
  externalId: string;
  churnStatus: string;
  daysSinceLast: number;
  totalSpend: number;
  clvEstimate: number;
}

export interface ChurnSummary {
  status: { active: number; atRisk: number; churn: number; total: number };
  rates: { atRisk: number; churn: number; risk: number };
  thresholdMultiplier: number;
  topAtRisk: ChurnRiskCustomer[];
  topChurn: ChurnRiskCustomer[];
}

export interface ImportSummary {
  uploadId: string;
  filename: string;
  rowCount: number;
  validCount: number;
  discardedCount: number;
  customers: number;
  referenceDate: string;
  errors: { row: number; reason: string }[];
  warnings: { row: number; reason: string }[];
  errorCounts: Record<string, number>;
  warningCounts: Record<string, number>;
  errorTotal: number;
  warningTotal: number;
}

export interface WorkspaceSettings {
  churnMultiplier: number;
  clvMargin: number;
  clvLifespanMonths: number;
}

export interface SettingsResponse {
  settings: WorkspaceSettings;
}

export interface UpdateSettingsResponse {
  settings: WorkspaceSettings;
  recomputedCustomers: number;
}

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

export interface BillingResponse {
  mode: "demo";
  currentPlanId: PlanId;
  planStartedAt: string;
  isOwner: boolean;
  plans: PlanDefinition[];
  usage: {
    customers: number;
    uploadsThisMonth: number;
  };
}
