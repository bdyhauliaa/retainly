import { parse } from "csv-parse/sync";
import { HttpError, badRequest } from "../../utils/http";

export const REQUIRED_COLUMNS = ["order_id", "order_date", "customer_id"];
export const AMOUNT_COLUMNS = ["total", "total_amount"];

export interface ParseOutcome {
  rows: Record<string, string>[];
  headers: string[];
  missing: string[];
}

const normalizeHeader = (header: string) =>
  header.trim().toLowerCase().replace(/\s+/g, "_");

export function parseCsv(buffer: Buffer): ParseOutcome {
  let rows: Record<string, string>[] = [];
  let headers: string[] = [];

  if (buffer.toString("utf8").replace(/^\uFEFF/, "").trim() === "") {
    throw badRequest(
      "File CSV kosong atau tidak memiliki baris judul. Unduh template untuk melihat format yang benar."
    );
  }

  try {
    rows = parse(buffer, {
      columns: (header: string[]) => {
        const normalized = header.map(normalizeHeader);

        if (normalized.some((column) => !column)) {
          throw new HttpError(400, "Nama kolom CSV tidak boleh kosong.");
        }

        const duplicates = [
          ...new Set(
            normalized.filter(
              (column, index) => normalized.indexOf(column) !== index
            )
          ),
        ];

        if (duplicates.length > 0) {
          throw new HttpError(
            400,
            `Nama kolom CSV duplikat: ${duplicates.join(", ")}.`
          );
        }

        headers = normalized;
        return normalized;
      },
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: true,
    }) as Record<string, string>[];
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw badRequest(
      "File CSV tidak bisa dibaca. Pastikan file menggunakan pemisah koma dan memiliki baris judul."
    );
  }

  if (headers.length === 0) {
    throw badRequest(
      "File CSV kosong atau tidak memiliki baris judul. Unduh template untuk melihat format yang benar."
    );
  }

  if (rows.length === 0) {
    throw badRequest(
      "File CSV tidak memiliki baris data. Tambahkan minimal satu transaksi."
    );
  }

  const missing = REQUIRED_COLUMNS.filter(
    (column) => !headers.includes(column)
  );

  if (!AMOUNT_COLUMNS.some((column) => headers.includes(column))) {
    missing.push("total (atau total_amount)");
  }

  return { rows, headers, missing };
}
