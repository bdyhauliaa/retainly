import type { CleanOrder, CleanResult } from "../types";

const pad = (value: number) => String(value).padStart(2, "0");

const isoDate = (year: number, month: number, day: number): string | null => {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${pad(month)}-${pad(day)}`;
};

export function normalizeDate(value: string | undefined): string | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;

  let match = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (match) {
    return isoDate(Number(match[1]), Number(match[2]), Number(match[3]));
  }

  match = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (match) {
    return isoDate(Number(match[3]), Number(match[2]), Number(match[1]));
  }

  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) {
    const date = new Date(parsed);
    return isoDate(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate()
    );
  }

  return null;
}

export function normalizeMoney(value: string | undefined): number | null {
  const cleaned = (value ?? "").replace(/[^\d.,-]/g, "").trim();
  if (!cleaned) return null;

  let normalized = cleaned;
  const hasComma = normalized.includes(",");
  const hasDot = normalized.includes(".");

  if (hasComma && hasDot) {
    if (normalized.lastIndexOf(",") > normalized.lastIndexOf(".")) {
      normalized = normalized.replace(/\./g, "").replace(",", ".");
    } else {
      normalized = normalized.replace(/,/g, "");
    }
  } else if (hasComma) {
    const parts = normalized.split(",");
    normalized =
      parts.length === 2 && parts[1].length <= 2
        ? parts.join(".")
        : normalized.replace(/,/g, "");
  } else if (hasDot) {
    const parts = normalized.split(".");
    const last = parts[parts.length - 1];
    if (parts.length > 2 || last.length === 3) {
      normalized = normalized.replace(/\./g, "");
    }
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed)) return null;

  return Math.round(parsed);
}

const CANCELLED_STATUSES = new Set([
  "cancelled",
  "canceled",
  "returned",
  "refund",
  "refunded",
  "batal",
  "dikembalikan",
]);

export function cleanRows(rows: Record<string, string>[]): CleanResult {
  const errors: { row: number; reason: string }[] = [];
  const orders: CleanOrder[] = [];
  const seenOrders = new Set<string>();
  const rowCount = rows.length;

  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const orderId = (row.order_id ?? "").trim();
    const customerId = (row.customer_id ?? "").trim();
    const orderDate = normalizeDate(row.order_date);
    const total = normalizeMoney(row.total);
    const status = (row.status ?? "completed").trim().toLowerCase();

    if (!orderId) {
      errors.push({ row: rowNumber, reason: "order_id kosong" });
      return;
    }
    if (!customerId) {
      errors.push({ row: rowNumber, reason: "customer_id kosong" });
      return;
    }
    if (!orderDate) {
      errors.push({ row: rowNumber, reason: "order_date tidak valid" });
      return;
    }
    if (total === null) {
      errors.push({ row: rowNumber, reason: "total tidak valid" });
      return;
    }
    if (total <= 0) {
      errors.push({ row: rowNumber, reason: "total nol atau negatif" });
      return;
    }
    if (CANCELLED_STATUSES.has(status)) {
      errors.push({ row: rowNumber, reason: `status ${status} diabaikan` });
      return;
    }
    if (seenOrders.has(orderId)) {
      errors.push({ row: rowNumber, reason: "order_id duplikat" });
      return;
    }

    seenOrders.add(orderId);

    orders.push({
      orderId,
      customerId,
      customerName: (row.customer_name ?? "").trim() || undefined,
      phone: (row.phone ?? "").trim() || undefined,
      orderDate,
      total,
      channel: (row.channel ?? "").trim() || undefined,
      status: status || "completed",
    });
  });

  return {
    orders,
    rowCount,
    discarded: rowCount - orders.length,
    errors: errors.slice(0, 50),
  };
}
