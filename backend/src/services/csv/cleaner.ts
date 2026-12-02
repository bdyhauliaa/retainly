import type { CleanOrder, CleanResult } from "../types";

const pad = (value: number) => String(value).padStart(2, "0");
const MAX_REPORTED = 50;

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

const TIME_SUFFIX =
  "(?:[T\\s]\\d{1,2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?(?:Z|[+-]\\d{2}:?\\d{2})?)?";

const ISO_DATE_PATTERN = new RegExp(
  `^(\\d{4})[-/](\\d{1,2})[-/](\\d{1,2})${TIME_SUFFIX}$`
);
const DAY_FIRST_DATE_PATTERN = new RegExp(
  `^(\\d{1,2})[-/](\\d{1,2})[-/](\\d{4})${TIME_SUFFIX}$`
);

export function normalizeDate(value: string | undefined): string | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;

  // Tanggal boleh diikuti timestamp, tetapi tidak boleh diikuti teks acak.
  let match = raw.match(ISO_DATE_PATTERN);
  if (match) {
    return isoDate(Number(match[1]), Number(match[2]), Number(match[3]));
  }

  match = raw.match(DAY_FIRST_DATE_PATTERN);
  if (match) {
    return isoDate(Number(match[3]), Number(match[2]), Number(match[1]));
  }

  return null;
}

const stripCurrencyPrefix = (value: string) =>
  value.replace(/^(rp|idr)\.?\s*/i, "").replace(/\s+/g, "");

/**
 * Menerima format umum rupiah:
 * 89000, Rp 89.000, 89,000, 1.234.567, 1,234.56, Rp 1.234,56.
 * Menolak notasi ilmiah, huruf acak, dan pemisah yang tidak beraturan.
 */
export function normalizeMoney(value: string | undefined): number | null {
  const raw = stripCurrencyPrefix((value ?? "").trim());
  if (!raw) return null;
  if (!/^[+-]?\d[\d.,]*$/.test(raw) || !/\d$/.test(raw)) return null;

  const sign = raw.startsWith("-") ? -1 : 1;
  const unsigned = raw.replace(/^[+-]/, "");
  const lastDot = unsigned.lastIndexOf(".");
  const lastComma = unsigned.lastIndexOf(",");

  let decimalSeparator: "." | "," | null = null;

  if (lastDot >= 0 && lastComma >= 0) {
    decimalSeparator = lastDot > lastComma ? "." : ",";
  } else if (lastDot >= 0 || lastComma >= 0) {
    const separator = lastDot >= 0 ? "." : ",";
    const parts = unsigned.split(separator);
    if (parts.length === 2 && parts[1].length >= 1 && parts[1].length <= 2) {
      decimalSeparator = separator;
    }
  }

  let integerPart = unsigned;
  let fractionPart = "";

  if (decimalSeparator) {
    const index = unsigned.lastIndexOf(decimalSeparator);
    integerPart = unsigned.slice(0, index);
    fractionPart = unsigned.slice(index + 1);
    if (!/^\d{1,2}$/.test(fractionPart)) return null;
  }

  const validInteger =
    /^\d+$/.test(integerPart) ||
    /^\d{1,3}(?:[.,]\d{3})+$/.test(integerPart);

  if (!validInteger) return null;

  const normalized = `${integerPart.replace(/[.,]/g, "")}.${
    fractionPart || "0"
  }`;
  const parsed = Number(normalized);

  if (!Number.isFinite(parsed)) return null;

  return sign * Math.round(parsed);
}

const NON_REVENUE_STATUSES = new Set([
  "cancelled",
  "canceled",
  "returned",
  "refund",
  "refunded",
  "failed",
  "expired",
  "pending",
  "processing",
  "unpaid",
  "awaiting_payment",
  "batal",
  "dikembalikan",
  "gagal",
  "kedaluwarsa",
  "menunggu",
  "diproses",
]);

const KNOWN_STATUSES = new Set([
  "completed",
  "complete",
  "paid",
  "shipped",
  "delivered",
  "settled",
  "success",
  "selesai",
  "dibayar",
  "dikirim",
  "terkirim",
]);

const countReasons = (items: { reason: string }[]) =>
  items.reduce<Record<string, number>>((counts, item) => {
    counts[item.reason] = (counts[item.reason] ?? 0) + 1;
    return counts;
  }, {});

export function cleanRows(rows: Record<string, string>[]): CleanResult {
  const errors: { row: number; reason: string }[] = [];
  const warnings: { row: number; reason: string }[] = [];
  const orders: CleanOrder[] = [];
  const seenOrders = new Set<string>();
  const rowCount = rows.length;
  const today = new Date().toISOString().slice(0, 10);

  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const orderId = (row.order_id ?? "").trim();
    const customerId = (row.customer_id ?? "").trim();
    const orderDate = normalizeDate(row.order_date);
    const totalRaw = (row.total ?? "").trim();
    const totalAmountRaw = (row.total_amount ?? "").trim();
    const status = (row.status ?? "").trim().toLowerCase() || "completed";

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
    if (orderDate > today) {
      errors.push({ row: rowNumber, reason: "order_date di masa depan" });
      return;
    }

    let total: number | null = null;

    if (totalRaw && totalAmountRaw) {
      const totalValue = normalizeMoney(totalRaw);
      const amountValue = normalizeMoney(totalAmountRaw);

      if (totalValue === null || amountValue === null) {
        errors.push({
          row: rowNumber,
          reason: "total atau total_amount tidak valid",
        });
        return;
      }

      if (totalValue !== amountValue) {
        errors.push({
          row: rowNumber,
          reason: "total dan total_amount berbeda",
        });
        return;
      }

      total = totalValue;
    } else if (totalRaw || totalAmountRaw) {
      total = normalizeMoney(totalRaw || totalAmountRaw);
    } else {
      errors.push({
        row: rowNumber,
        reason: "total atau total_amount kosong",
      });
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
    if (seenOrders.has(orderId)) {
      errors.push({ row: rowNumber, reason: "order_id duplikat" });
      return;
    }
    if (NON_REVENUE_STATUSES.has(status)) {
      errors.push({ row: rowNumber, reason: `status ${status} diabaikan` });
      return;
    }
    if (!KNOWN_STATUSES.has(status)) {
      warnings.push({
        row: rowNumber,
        reason: `status ${status} tidak dikenali; order tetap dihitung`,
      });
    }

    const qtyRaw =
      (row.qty ?? "").trim() || (row.quantity ?? "").trim();
    if (qtyRaw && (!/^\d+$/.test(qtyRaw) || Number(qtyRaw) <= 0)) {
      warnings.push({
        row: rowNumber,
        reason: "qty tidak valid; metadata diabaikan",
      });
    }

    const priceRaw = (row.price ?? "").trim();
    if (priceRaw) {
      const price = normalizeMoney(priceRaw);
      if (price === null || price < 0) {
        warnings.push({
          row: rowNumber,
          reason: "price tidak valid; metadata diabaikan",
        });
      }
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
      status,
    });
  });

  return {
    orders,
    rowCount,
    discarded: rowCount - orders.length,
    errors: errors.slice(0, MAX_REPORTED),
    warnings: warnings.slice(0, MAX_REPORTED),
    errorCounts: countReasons(errors),
    warningCounts: countReasons(warnings),
    errorTotal: errors.length,
    warningTotal: warnings.length,
  };
}
