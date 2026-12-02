import { parse } from "csv-parse/sync";
import { badRequest } from "../../utils/http";

export const REQUIRED_COLUMNS = [
  "order_id",
  "order_date",
  "customer_id",
  "total",
];

export interface ParseOutcome {
  rows: Record<string, string>[];
  headers: string[];
  missing: string[];
}

const normalizeHeader = (header: string) =>
  header.trim().toLowerCase().replace(/\s+/g, "_");

export function parseCsv(buffer: Buffer): ParseOutcome {
  let rows: Record<string, string>[] = [];

  try {
    rows = parse(buffer, {
      columns: (header: string[]) => header.map(normalizeHeader),
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: true,
    }) as Record<string, string>[];
  } catch {
    throw badRequest(
      "File CSV tidak bisa dibaca. Pastikan file menggunakan pemisah koma dan memiliki baris judul."
    );
  }

  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  const missing = REQUIRED_COLUMNS.filter((column) => !headers.includes(column));

  return { rows, headers, missing };
}
