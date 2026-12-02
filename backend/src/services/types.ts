export interface CleanOrder {
  orderId: string;
  customerId: string;
  customerName?: string;
  phone?: string;
  orderDate: string;
  total: number;
  channel?: string;
  status: string;
}

export interface CleanResult {
  orders: CleanOrder[];
  rowCount: number;
  discarded: number;
  errors: { row: number; reason: string }[];
  warnings: { row: number; reason: string }[];
  errorCounts: Record<string, number>;
  warningCounts: Record<string, number>;
  errorTotal: number;
  warningTotal: number;
}

export interface CustomerAggregate {
  externalId: string;
  name?: string;
  phone?: string;
  firstOrderAt: string;
  lastOrderAt: string;
  ordersCount: number;
  totalSpend: number;
}

export type ChurnStatus = "active" | "at-risk" | "churn";

export interface ScoredCustomer extends CustomerAggregate {
  rfmR: number;
  rfmF: number;
  rfmM: number;
  rfmScore: string;
  segment: string;
}

export interface ChurnCustomer extends ScoredCustomer {
  churnStatus: ChurnStatus;
  daysSinceLast: number;
  intervalDays: number;
}

export interface ValuedCustomer extends ChurnCustomer {
  avgOrderValue: number;
  clvHistorical: number;
  clvEstimate: number;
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
