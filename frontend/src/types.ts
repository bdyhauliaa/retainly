export interface Workspace {
  id: string;
  name: string;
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
    repeatRate: number;
    revenue: number;
    atRisk: number;
    churn: number;
    avgClv: number;
    avgOrders: number;
  };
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

export interface RetentionResponse {
  repeatRate: number;
  totalCustomers: number;
  cohorts: {
    cohort: string;
    size: number;
    months: { offset: number; retained: number; rate: number }[];
  }[];
}

export interface ClvResponse {
  average: number;
  median: number;
  total: number;
  buckets: { label: string; count: number }[];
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

export interface ImportSummary {
  uploadId: string;
  filename: string;
  rowCount: number;
  validCount: number;
  discardedCount: number;
  customers: number;
  referenceDate: string;
  errors: { row: number; reason: string }[];
}
