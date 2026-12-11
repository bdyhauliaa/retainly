import { eq } from "drizzle-orm";
import { db } from "../db/client";
import {
  customers,
  orders,
  uploads,
  type WorkspaceSettings,
} from "../db/schema";
import { badRequest } from "../utils/http";
import { assignChurn } from "./analytics/churn";
import { assignClv } from "./analytics/clv";
import { assignRfm } from "./analytics/rfm";
import { cleanRows } from "./csv/cleaner";
import { parseCsv } from "./csv/parser";
import type {
  CleanOrder,
  CustomerAggregate,
  ImportSummary,
  ValuedCustomer,
} from "./types";

const MAX_ORDERS = 200_000;
const CHUNK_SIZE = 500;

const chunks = <T>(items: T[], size: number): T[][] => {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }
  return result;
};

const maxDate = (values: string[]): string => {
  if (values.length === 0) {
    return new Date().toISOString().slice(0, 10);
  }
  return values.reduce((latest, value) => (value > latest ? value : latest));
};

export function buildProfiles(
  cleanedOrders: CleanOrder[],
  settings: WorkspaceSettings
): { profiles: ValuedCustomer[]; referenceDate: string } {
  const referenceDate = maxDate(cleanedOrders.map((order) => order.orderDate));
  const grouped = new Map<
    string,
    { name?: string; phone?: string; orders: CleanOrder[] }
  >();

  for (const order of cleanedOrders) {
    const entry = grouped.get(order.customerId) ?? { orders: [] };
    entry.orders.push(order);
    if (!entry.name && order.customerName) entry.name = order.customerName;
    if (!entry.phone && order.phone) entry.phone = order.phone;
    grouped.set(order.customerId, entry);
  }

  const aggregates: CustomerAggregate[] = [];

  for (const [externalId, entry] of grouped.entries()) {
    const sorted = [...entry.orders].sort((a, b) =>
      a.orderDate.localeCompare(b.orderDate)
    );
    const firstOrder = sorted[0];
    const lastOrder = sorted[sorted.length - 1];

    if (!firstOrder || !lastOrder) continue;

    const totalSpend = sorted.reduce((sum, order) => sum + order.total, 0);

    aggregates.push({
      externalId,
      name: entry.name,
      phone: entry.phone,
      firstOrderAt: firstOrder.orderDate,
      lastOrderAt: lastOrder.orderDate,
      ordersCount: sorted.length,
      totalSpend,
    });
  }

  const scored = assignRfm(aggregates, referenceDate);
  const churned = assignChurn(scored, referenceDate, settings.churnMultiplier);
  const profiles = assignClv(
    churned,
    settings.clvMargin,
    settings.clvLifespanMonths
  );

  return { profiles, referenceDate };
}

export async function importTransactions(
  workspaceId: string,
  filename: string,
  buffer: Buffer,
  settings: WorkspaceSettings
): Promise<ImportSummary> {
  const parsed = parseCsv(buffer);

  if (parsed.missing.length > 0) {
    throw badRequest(
      `Kolom wajib tidak ditemukan: ${parsed.missing.join(", ")}. Unduh template untuk melihat format yang benar.`,
      { missing: parsed.missing }
    );
  }

  const cleaned = cleanRows(parsed.rows);

  if (cleaned.orders.length === 0) {
    throw badRequest(
      "Tidak ada baris valid di file ini. Periksa kembali kolom order_date, total, dan customer_id.",
      {
        rowCount: cleaned.rowCount,
        discardedCount: cleaned.discarded,
        errorTotal: cleaned.errorTotal,
        errorCounts: cleaned.errorCounts,
        errors: cleaned.errors,
        warnings: cleaned.warnings,
        warningTotal: cleaned.warningTotal,
        warningCounts: cleaned.warningCounts,
      }
    );
  }

  if (cleaned.orders.length > MAX_ORDERS) {
    throw badRequest(
      `File terlalu besar (${cleaned.orders.length} baris). Maksimal ${MAX_ORDERS} baris per unggahan.`
    );
  }

  const { profiles, referenceDate } = buildProfiles(cleaned.orders, settings);
  const profileByExternalId = new Map(
    profiles.map((profile) => [profile.externalId, profile])
  );

  const uploadId = await db.transaction(async (tx) => {
    await tx.delete(orders).where(eq(orders.workspaceId, workspaceId));
    await tx.delete(customers).where(eq(customers.workspaceId, workspaceId));

    const [upload] = await tx
      .insert(uploads)
      .values({
        workspaceId,
        filename,
        rowCount: cleaned.rowCount,
        validCount: cleaned.orders.length,
        discardedCount: cleaned.discarded,
        status: "processed",
        errorSummary: cleaned.errors,
      })
      .returning({ id: uploads.id });

    if (!upload) {
      throw new Error("Gagal mencatat riwayat unggahan.");
    }

    const insertedCustomers: { id: string; externalId: string }[] = [];

    for (const batch of chunks(profiles, CHUNK_SIZE)) {
      const rows = await tx
        .insert(customers)
        .values(
          batch.map((profile) => ({
            workspaceId,
            externalId: profile.externalId,
            name: profile.name ?? null,
            phone: profile.phone ?? null,
            firstOrderAt: profile.firstOrderAt,
            lastOrderAt: profile.lastOrderAt,
            ordersCount: profile.ordersCount,
            totalSpend: profile.totalSpend,
            avgOrderValue: profile.avgOrderValue,
            rfmR: profile.rfmR,
            rfmF: profile.rfmF,
            rfmM: profile.rfmM,
            rfmScore: profile.rfmScore,
            segment: profile.segment,
            churnStatus: profile.churnStatus,
            daysSinceLast: profile.daysSinceLast,
            clvHistorical: profile.clvHistorical,
            clvEstimate: profile.clvEstimate,
          }))
        )
        .returning({ id: customers.id, externalId: customers.externalId });

      insertedCustomers.push(...rows);
    }

    const idByExternalId = new Map(
      insertedCustomers.map((row) => [row.externalId, row.id])
    );

    for (const batch of chunks(cleaned.orders, CHUNK_SIZE)) {
      await tx.insert(orders).values(
        batch.map((order) => {
          const profile = profileByExternalId.get(order.customerId);
          const customerId = idByExternalId.get(order.customerId);

          if (!profile || !customerId) {
            throw badRequest(
              `Data pelanggan ${order.customerId} tidak konsisten.`
            );
          }

          return {
            workspaceId,
            uploadId: upload.id,
            externalOrderId: order.orderId,
            customerId,
            orderDate: order.orderDate,
            total: order.total,
            channel: order.channel ?? null,
            status: order.status,
          };
        })
      );
    }

    return upload.id;
  });

  return {
    uploadId,
    filename,
    rowCount: cleaned.rowCount,
    validCount: cleaned.orders.length,
    discardedCount: cleaned.discarded,
    customers: profiles.length,
    referenceDate,
    errors: cleaned.errors,
    warnings: cleaned.warnings,
    errorCounts: cleaned.errorCounts,
    warningCounts: cleaned.warningCounts,
    errorTotal: cleaned.errorTotal,
    warningTotal: cleaned.warningTotal,
  };
}
