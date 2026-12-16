import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { ErrorNote } from "../components/Ui";
import { api, ApiError } from "../lib/api";
import { numberId, shortDate } from "../lib/format";
import type { BillingResponse, ImportSummary } from "../types";

type ResultTab = "summary" | "errors" | "warnings";

type CsvPreview = {
  headers: string[];
  rows: string[][];
};

type MappingField =
  | "order_id"
  | "order_date"
  | "customer_id"
  | "total"
  | "customer_name"
  | "phone"
  | "product"
  | "channel"
  | "status";

const REQUIRED_FIELDS: MappingField[] = [
  "order_id",
  "order_date",
  "customer_id",
  "total",
];

const OPTIONAL_FIELDS: MappingField[] = [
  "customer_name",
  "phone",
  "product",
  "channel",
  "status",
];

const FIELD_LABELS: Record<MappingField, string> = {
  order_id: "Order ID",
  order_date: "Tanggal order",
  customer_id: "ID pelanggan",
  total: "Total belanja",
  customer_name: "Nama pelanggan",
  phone: "Nomor WhatsApp",
  product: "Produk",
  channel: "Kanal",
  status: "Status order",
};

const FIELD_ALIASES: Record<MappingField, string[]> = {
  order_id: ["order_id", "orderid", "id_order", "id_pesanan", "invoice", "invoice_id", "no_order"],
  order_date: ["order_date", "tanggal", "tanggal_order", "date", "tgl", "tgl_order"],
  customer_id: ["customer_id", "customerid", "id_customer", "id_pelanggan", "pelanggan_id"],
  total: ["total", "total_amount", "nominal", "amount", "grand_total", "total_belanja"],
  customer_name: ["customer_name", "nama", "nama_pelanggan", "name"],
  phone: ["phone", "no_whatsapp", "whatsapp", "telepon", "no_hp", "hp"],
  product: ["product", "produk", "item", "nama_produk"],
  channel: ["channel", "kanal", "sumber", "marketplace"],
  status: ["status", "status_order", "order_status"],
};

const REQUIRED_COLUMNS = ["order_id", "order_date", "customer_id", "total"];
const OPTIONAL_COLUMNS = ["customer_name", "phone", "product", "channel", "status"];

const STEPS = [
  { title: "Pilih file", description: "Unggah CSV" },
  { title: "Pemetaan", description: "Cocokkan kolom" },
  { title: "Hasil", description: "Tinjau ringkasan" },
];

const CheckIcon = ({ className = "h-3 w-3" }: { className?: string }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2.4}
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
  </svg>
);

const parseCsvLine = (line: string): string[] => {
  const result: string[] = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];

    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }

    if (char === "," && !quoted) {
      result.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  result.push(current.trim());
  return result;
};

const stripBom = (value: string) => value.replace(/^\uFEFF/, "").trim();

const escapeCsv = (value: string) =>
  /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

function IssueList({
  items,
  counts,
  total,
  tone,
}: {
  items: { row: number; reason: string }[];
  counts: Record<string, number>;
  total: number;
  tone: "error" | "warning";
}) {
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const styles =
    tone === "error"
      ? {
          chip: "bg-[#F7E3E1] text-[#B42318]",
          border: "border-[#E8C9C6]",
        }
      : {
          chip: "bg-[#F8E9DA] text-[#A65A1F]",
          border: "border-[#EAD3BE]",
        };

  if (total === 0 && items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/40 py-8 text-center">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E7F0DF] text-[#2F6B47]">
          <CheckIcon className="h-4 w-4" />
        </span>
        <p className="mt-2 text-[11px] font-medium text-ink">
          Tidak ada {tone === "error" ? "error" : "peringatan"} pada file ini.
        </p>
        <p className="mt-0.5 text-[9.5px] text-muted">
          Semua baris yang lolos validasi siap dipakai.
        </p>
      </div>
    );
  }

  return (
    <div>
      {entries.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {entries.map(([reason, count]) => (
            <span
              key={reason}
              className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${styles.chip}`}
            >
              {reason} · {numberId(count)}
            </span>
          ))}
        </div>
      ) : null}

      {items.length > 0 ? (
        <div className={`max-h-72 overflow-auto rounded-xl border ${styles.border}`}>
          <table className="min-w-full">
            <thead className="sticky top-0 border-b border-line bg-[#F4F1E8]">
              <tr>
                <th className="th w-24">Baris</th>
                <th className="th">Alasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E3D7]">
              {items.map((row) => (
                <tr key={`${row.row}-${row.reason}`}>
                  <td className="num px-3.5 py-2 text-[10.5px] text-muted">
                    baris {row.row}
                  </td>
                  <td className="px-3.5 py-2 text-[11px]">{row.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

export function Import() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planLimit, setPlanLimit] = useState(false);
  const [billing, setBilling] = useState<BillingResponse | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [resultTab, setResultTab] = useState<ResultTab>("summary");
  const [preview, setPreview] = useState<CsvPreview | null>(null);
  const [mapping, setMapping] = useState<Partial<Record<MappingField, string>>>({});

  const loadBilling = useCallback(() => {
    api
      .get<BillingResponse>("/billing")
      .then((data) => setBilling(data))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadBilling();
  }, [loadBilling]);

  const currentPlan =
    billing?.plans.find((plan) => plan.id === billing.currentPlanId) ?? null;

  const autoMap = (headers: string[]) => {
    const next: Partial<Record<MappingField, string>> = {};
    const normalized = headers.map((header) =>
      header.trim().toLowerCase().replace(/\s+/g, "_")
    );

    (Object.keys(FIELD_ALIASES) as MappingField[]).forEach((field) => {
      const found = headers.find((header, index) => {
        const key = normalized[index];
        return key === field || FIELD_ALIASES[field].includes(key);
      });
      if (found) next[field] = found;
    });

    setMapping(next);
  };

  const readPreview = async (next: File) => {
    try {
      const text = await next.slice(0, 64 * 1024).text();
      const lines = text
        .split(/\r?\n/)
        .filter((line) => line.trim().length > 0)
        .slice(0, 6);

      if (lines.length === 0) {
        setError("File CSV kosong atau tidak bisa dibaca.");
        return;
      }

      const headers = parseCsvLine(lines[0]).map(stripBom);
      const rows = lines.slice(1).map(parseCsvLine);
      setPreview({ headers, rows });
      autoMap(headers);
    } catch {
      setError("Gagal membaca preview CSV.");
    }
  };

  const pickFile = (next: File | null) => {
    setError(null);
    setPlanLimit(false);
    setSummary(null);
    setFile(next);
    setPreview(null);
    setMapping({});
    setResultTab("summary");
    if (next) void readPreview(next);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files?.[0] ?? null;
    if (dropped) pickFile(dropped);
  };

  const selectedHeaders = Object.values(mapping).filter(Boolean) as string[];
  const duplicateMapping =
    new Set(selectedHeaders).size !== selectedHeaders.length;
  const mappingComplete =
    !preview ||
    (REQUIRED_FIELDS.every((field) => Boolean(mapping[field])) &&
      !duplicateMapping);

  const buildMappedFile = async (): Promise<File> => {
    if (!file || !preview) return file as File;

    const text = await file.text();
    const newlineIndex = text.search(/\r?\n/);
    const headerLine = newlineIndex === -1 ? text : text.slice(0, newlineIndex);
    const rest = newlineIndex === -1 ? "" : text.slice(newlineIndex);
    const originalHeaders = parseCsvLine(headerLine).map(stripBom);
    const canonicalByHeader = new Map<string, string>();

    (Object.keys(mapping) as MappingField[]).forEach((field) => {
      const header = mapping[field];
      if (header) canonicalByHeader.set(header, field);
    });

    const mappedHeaders = originalHeaders.map(
      (header) => canonicalByHeader.get(header) ?? header
    );
    const newHeader = mappedHeaders.map(escapeCsv).join(",");

    return new File([newHeader + rest], file.name, { type: "text/csv" });
  };

  const handleUpload = async () => {
    if (!file) return;
    if (!mappingComplete) {
      setError("Lengkapi pemetaan kolom wajib sebelum memproses.");
      return;
    }
    setLoading(true);
    setError(null);
    setPlanLimit(false);

    try {
      const form = new FormData();
      form.append("file", await buildMappedFile());
      const result = await api.upload<ImportSummary>("/uploads", form);
      setSummary(result);
      setFile(null);
      setPreview(null);
      setMapping({});
      if (inputRef.current) inputRef.current.value = "";
      setResultTab(
        result.errorTotal > 0 ? "errors" : result.warningTotal > 0 ? "warnings" : "summary"
      );
      loadBilling();
    } catch (err) {
      const details = err instanceof ApiError ? err.details : undefined;
      const isPlanLimit =
        typeof details === "object" &&
        details !== null &&
        (details as { code?: string }).code === "PLAN_LIMIT";
      setPlanLimit(isPlanLimit);
      setError(err instanceof Error ? err.message : "Gagal mengunggah");
    } finally {
      setLoading(false);
    }
  };

  const handleTemplate = useCallback(async () => {
    try {
      await api.download("/uploads/template", "template_transaksi.csv");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunduh template");
    }
  }, []);

  const handleSample = useCallback(async () => {
    try {
      await api.download("/uploads/sample", "sample_retainly.csv");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunduh contoh CSV");
    }
  }, []);

  const currentStep = summary ? 2 : file ? 1 : 0;
  const validWidth =
    summary && summary.rowCount > 0
      ? (summary.validCount / summary.rowCount) * 100
      : 0;
  const discardWidth =
    summary && summary.rowCount > 0
      ? (summary.discardedCount / summary.rowCount) * 100
      : 0;
  const validShare =
    summary && summary.rowCount > 0
      ? Math.round((summary.validCount / summary.rowCount) * 100)
      : 0;

  return (
    <>
      <section className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-forest" />
            Impor Data
          </span>
          <h1 className="mt-2.5 font-display text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink">
            Impor data
          </h1>
          <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted">
            Unggah riwayat transaksi; Retainly akan membersihkan data dan
            menghitung analitik RFM, churn, serta CLV untuk workspace ini.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-secondary" onClick={handleSample}>
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0 4-4m-4 4-4-4M4 20h16" />
            </svg>
            Contoh CSV
          </button>
          <button type="button" className="btn-primary" onClick={handleTemplate}>
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Zm0 0v5h5M9 13h6M9 17h4" />
            </svg>
            Template CSV
          </button>
        </div>
      </section>

      {billing && currentPlan ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/65 px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10.5px] text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-limeSoft px-2.5 py-1 text-[9.5px] font-semibold text-forest">
              <span className="h-1.5 w-1.5 rounded-full bg-forest" />
              Paket {currentPlan.name}
            </span>
            <span>
              Batas{" "}
              <strong className="font-semibold text-ink">
                {numberId(currentPlan.maxCustomers)} pelanggan
              </strong>
            </span>
            <span className="hidden text-lineStrong sm:inline">·</span>
            <span>
              {currentPlan.maxUploadsPerMonth === null
                ? `Unggah CSV tak dibatasi (${numberId(billing.usage.uploadsThisMonth)} unggahan bulan ini)`
                : `${numberId(billing.usage.uploadsThisMonth)} / ${numberId(currentPlan.maxUploadsPerMonth)} unggahan bulan ini`}
            </span>
          </div>
          <Link
            to="/pricing"
            className="text-[10.5px] font-semibold text-forest hover:underline"
          >
            Lihat Paket & Harga →
          </Link>
        </div>
      ) : null}

      {error ? (
        <div className="mb-4">
          {planLimit ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E8C9C6] bg-[#F7E3E1] px-4 py-3 text-[11.5px] text-[#B42318]">
              <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.3 3.9 2.4 17.4A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z" />
              </svg>
              <span className="flex-1">{error}</span>
              <Link
                to="/pricing"
                className="rounded-lg border border-[#D9B3AF] bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#B42318]"
              >
                Lihat Paket & Harga
              </Link>
            </div>
          ) : (
            <ErrorNote message={error} />
          )}
        </div>
      ) : null}

      <div className="mb-4 rounded-[22px] border border-line bg-white/70 p-2 shadow-card">
        <div className="grid gap-1.5 sm:grid-cols-3">
          {STEPS.map((step, index) => {
            const done = index < currentStep;
            const active = index === currentStep;
            return (
              <div
                key={step.title}
                className={`flex items-center gap-2.5 rounded-2xl px-3 py-2.5 transition ${
                  active
                    ? "bg-forest text-white shadow-[0_12px_24px_-18px_rgba(17,26,21,0.85)]"
                    : done
                      ? "bg-limeSoft/65"
                      : "bg-transparent"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    active
                      ? "bg-lime text-forestDeep"
                      : done
                        ? "bg-forest text-lime"
                        : "bg-soft text-muted"
                  }`}
                >
                  {done ? <CheckIcon className="h-3 w-3" /> : index + 1}
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-[11px] font-semibold ${
                      active
                        ? "text-white"
                        : done
                          ? "text-ink"
                          : "text-muted"
                    }`}
                  >
                    {step.title}
                  </p>
                  <p
                    className={`text-[9.5px] ${
                      active ? "text-white/55" : "text-muted"
                    }`}
                  >
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.45fr_1fr]">
        <div className="card p-4 sm:p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-limeSoft text-forest">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                </svg>
              </span>
              <div>
                <h2 className="font-display text-[14px] font-bold text-ink">
                  Unggah file transaksi
                </h2>
                <p className="text-[10px] text-muted">
                  CSV riwayat order pelanggan
                </p>
              </div>
            </div>
            <span className="rounded-full bg-[#F1EDE3] px-2.5 py-1 text-[9px] font-semibold text-muted">
              Langkah 1
            </span>
          </div>

          <label
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`relative flex cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-[22px] border border-dashed px-5 py-11 text-center transition sm:px-6 sm:py-12 ${
              dragging
                ? "border-forest bg-limeSoft/70 shadow-[inset_0_0_0_1px_rgba(36,64,47,0.12)]"
                : file
                  ? "border-forest/30 bg-limeSoft/35 hover:border-forest/45"
                  : "border-[#D5D0C2] bg-[#F4F1E8] hover:border-forest/35 hover:bg-limeSoft/35"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
            />

            {file ? (
              <>
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest text-lime shadow-[0_16px_30px_-20px_rgba(17,26,21,0.9)]">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Zm0 0v5h5M9 13h6M9 17h4" />
                  </svg>
                </span>
                <div className="max-w-full">
                  <p className="truncate font-display text-[15px] font-bold text-ink">
                    {file.name}
                  </p>
                  <p className="mt-1 text-[10px] text-muted">
                    {(file.size / 1024).toFixed(1)} KB · klik untuk mengganti file
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-white px-2.5 py-1 text-[9.5px] font-semibold text-forest">
                  <CheckIcon className="h-3 w-3" />
                  File siap diproses
                </span>
              </>
            ) : (
              <>
                <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-forest text-lime shadow-[0_16px_30px_-18px_rgba(17,26,21,0.9)]">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                  </svg>
                </span>
                <div>
                  <p className="font-display text-[15px] font-bold text-ink">
                    {dragging
                      ? "Lepaskan file di sini"
                      : "Tarik & lepas file CSV di sini"}
                  </p>
                  <p className="mt-1 text-[10.5px] text-muted">
                    atau{" "}
                    <span className="font-semibold text-forest">
                      klik untuk memilih file
                    </span>{" "}
                    dari perangkat
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-1.5 text-[9.5px] text-muted">
                  <span className="rounded-full border border-line bg-white/70 px-2 py-0.5">
                    Format .csv
                  </span>
                  <span className="rounded-full border border-line bg-white/70 px-2 py-0.5">
                    Maks 20 MB
                  </span>
                  <span className="rounded-full border border-line bg-white/70 px-2 py-0.5">
                    UTF-8 disarankan
                  </span>
                </div>
              </>
            )}
          </label>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-primary min-w-[168px]"
              onClick={handleUpload}
              disabled={!file || loading || !mappingComplete}
            >
              {loading ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/35 border-t-white" />
                  Memproses…
                </>
              ) : (
                <>
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                  </svg>
                  Unggah dan proses
                </>
              )}
            </button>
            {file ? (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => pickFile(null)}
                disabled={loading}
              >
                Batalkan
              </button>
            ) : null}
            {file && !mappingComplete ? (
              <span className="text-[10px] font-medium text-[#B42318]">
                Lengkapi pemetaan kolom wajib.
              </span>
            ) : (
              <span className="ml-auto text-[10px] text-muted">
                Data lama akan diganti oleh berkas baru.
              </span>
            )}
          </div>
        </div>

        <div className="card p-4 sm:p-5">
          {preview ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-limeSoft text-forest">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h10" />
                    </svg>
                  </span>
                  <div>
                    <h2 className="font-display text-[14px] font-bold text-ink">
                      Pemetaan kolom
                    </h2>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                      Cocokkan header CSV ke kolom Retainly. Kolom yang tidak
                      dipakai akan diabaikan.
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[9.5px] font-semibold ${
                    mappingComplete
                      ? "bg-limeSoft text-forest"
                      : "bg-[#F7E3E1] text-[#B42318]"
                  }`}
                >
                  {mappingComplete ? "Lengkap" : "Belum lengkap"}
                </span>
              </div>

              <p className="mt-4 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">
                Wajib dipetakan
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {REQUIRED_FIELDS.map((field) => (
                  <div key={field}>
                    <label className="label" htmlFor={`map-${field}`}>
                      {FIELD_LABELS[field]}{" "}
                      <span className="text-[#B42318]">*</span>
                    </label>
                    <select
                      id={`map-${field}`}
                      className={`input ${
                        mapping[field]
                          ? ""
                          : "border-[#E8C9C6] bg-[#FFF9F8]"
                      }`}
                      value={mapping[field] ?? ""}
                      onChange={(event) =>
                        setMapping((current) => ({
                          ...current,
                          [field]: event.target.value,
                        }))
                      }
                    >
                      <option value="">Pilih kolom…</option>
                      {preview.headers.map((header) => (
                        <option key={header} value={header}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <details className="mt-3 rounded-xl border border-line bg-[#F4F1E8]/70 px-3.5 py-2.5">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[10.5px] font-semibold text-muted">
                  Kolom opsional
                  <span className="text-[10px] text-muted">▾</span>
                </summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {OPTIONAL_FIELDS.map((field) => (
                    <div key={field}>
                      <label className="label" htmlFor={`map-${field}`}>
                        {FIELD_LABELS[field]}
                      </label>
                      <select
                        id={`map-${field}`}
                        className="input bg-white"
                        value={mapping[field] ?? ""}
                        onChange={(event) =>
                          setMapping((current) => ({
                            ...current,
                            [field]: event.target.value,
                          }))
                        }
                      >
                        <option value="">Tidak dipakai</option>
                        {preview.headers.map((header) => (
                          <option key={header} value={header}>
                            {header}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </details>

              {duplicateMapping ? (
                <p className="mt-3 rounded-xl border border-[#E8C9C6] bg-[#F7E3E1] px-3 py-2 text-[10px] font-medium text-[#B42318]">
                  Satu kolom CSV dipakai untuk lebih dari satu field. Pilih kolom
                  yang berbeda.
                </p>
              ) : null}

              <div className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Preview 5 baris
                  </p>
                  <span className="rounded-full bg-[#F1EDE3] px-2 py-0.5 text-[9px] font-medium text-muted">
                    {preview.headers.length} kolom
                  </span>
                </div>
                <div className="mt-2 max-h-48 overflow-auto rounded-xl border border-line">
                  <table className="min-w-full text-[9.5px]">
                    <thead className="sticky top-0 z-10 bg-[#F4F1E8]">
                      <tr>
                        {preview.headers.map((header) => (
                          <th key={header} className="th whitespace-nowrap py-2">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E3D7]">
                      {preview.rows.map((row, rowIndex) => (
                        <tr
                          key={rowIndex}
                          className="odd:bg-white/55 even:bg-[#F4F1E8]/30 hover:bg-limeSoft/25"
                        >
                          {preview.headers.map((_, cellIndex) => (
                            <td
                              key={cellIndex}
                              className="whitespace-nowrap px-3 py-1.5 text-[10px]"
                            >
                              {row[cellIndex] ?? ""}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-limeSoft text-forest">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Zm0 0v5h5" />
                  </svg>
                </span>
                <div>
                  <h2 className="font-display text-[14px] font-bold text-ink">
                    Format file
                  </h2>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                    Gunakan header kolom berikut. Nama kolom tambahan akan
                    diabaikan.
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-line bg-[#F4F1E8] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[9.5px] font-semibold uppercase tracking-[0.09em] text-muted">
                    Wajib
                  </h3>
                  <span className="text-[9px] text-muted">4 kolom</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {REQUIRED_COLUMNS.map((column) => (
                    <span
                      key={column}
                      className="rounded-full border border-[#EAD3BE] bg-[#F8E9DA] px-2.5 py-1 font-mono text-[9.5px] font-semibold text-[#A65A1F]"
                    >
                      {column}
                    </span>
                  ))}
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-2">
                  <h3 className="text-[9.5px] font-semibold uppercase tracking-[0.09em] text-muted">
                    Opsional
                  </h3>
                  <span className="text-[9px] text-muted">5 kolom</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {OPTIONAL_COLUMNS.map((column) => (
                    <span
                      key={column}
                      className="rounded-full border border-line bg-white/65 px-2.5 py-1 font-mono text-[9.5px] font-medium text-[#58645A]"
                    >
                      {column}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 overflow-hidden rounded-xl bg-forest p-3.5 text-white">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-lime">
                    Contoh header
                  </p>
                  <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[8px] font-medium text-white/60">
                    CSV
                  </span>
                </div>
                <code className="mt-1.5 block break-all font-mono text-[9.5px] leading-relaxed text-white/75">
                  order_id,order_date,customer_id,total,customer_name,phone,product,channel,status
                </code>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#D6E2CC] bg-limeSoft/50 px-3.5 py-3 text-[10px] leading-relaxed text-forest">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/70 text-[9px] font-bold">
                  i
                </span>
                <p>
                  Tanggal menerima format YYYY-MM-DD atau DD/MM/YYYY. Nominal
                  boleh berupa angka dengan pemisah ribuan dan awalan Rp. Baris
                  tidak valid akan dilaporkan, baris valid tetap diproses.
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {summary ? (
        <div className="card mt-3 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-gradient-to-r from-limeSoft/55 via-transparent to-transparent px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-forest text-lime shadow-[0_14px_26px_-18px_rgba(17,26,21,0.9)]">
                <CheckIcon className="h-4 w-4" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-[15px] font-bold text-ink">
                    {summary.filename}
                  </h2>
                  <span className="rounded-full bg-limeSoft px-2 py-0.5 text-[9px] font-semibold text-forest">
                    Selesai diproses
                  </span>
                </div>
                <p className="mt-0.5 text-[10.5px] text-muted">
                  Referensi data · {shortDate(summary.referenceDate)}
                </p>
              </div>
            </div>
            <Link to="/" className="btn-primary">
              Lihat ringkasan
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="grid gap-2.5 px-5 py-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-line bg-[#F4F1E8] px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] font-semibold uppercase tracking-[0.09em] text-muted">
                  Dibaca
                </p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/70 text-muted">
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Zm0 0v5h5" />
                  </svg>
                </span>
              </div>
              <p className="num mt-2 font-display text-[22px] font-bold leading-none text-ink">
                {numberId(summary.rowCount)}
              </p>
              <p className="mt-1 text-[9.5px] text-muted">baris</p>
            </div>

            <div className="rounded-2xl border border-[#C9DFBE] bg-limeSoft/45 px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] font-semibold uppercase tracking-[0.09em] text-[#2F6B47]">
                  Valid
                </p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/70 text-forest">
                  <CheckIcon className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="num mt-2 font-display text-[22px] font-bold leading-none text-forest">
                {numberId(summary.validCount)}
              </p>
              <p className="mt-1 text-[9.5px] text-[#4C6B57]">baris</p>
            </div>

            <div
              className={`rounded-2xl border px-4 py-3.5 ${
                summary.discardedCount > 0
                  ? "border-[#EAD3BE] bg-[#FBF2E8]"
                  : "border-line bg-[#F4F1E8]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`text-[9px] font-semibold uppercase tracking-[0.09em] ${
                    summary.discardedCount > 0
                      ? "text-[#A65A1F]"
                      : "text-muted"
                  }`}
                >
                  Dibuang
                </p>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                    summary.discardedCount > 0
                      ? "bg-white/70 text-[#A65A1F]"
                      : "bg-white/70 text-muted"
                  }`}
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
                  </svg>
                </span>
              </div>
              <p
                className={`num mt-2 font-display text-[22px] font-bold leading-none ${
                  summary.discardedCount > 0 ? "text-[#8A4B18]" : "text-ink"
                }`}
              >
                {numberId(summary.discardedCount)}
              </p>
              <p className="mt-1 text-[9.5px] text-muted">baris</p>
            </div>

            <div className="rounded-2xl border border-forestDeep bg-forest px-4 py-3.5 text-white shadow-[0_16px_30px_-22px_rgba(17,26,21,0.9)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] font-semibold uppercase tracking-[0.09em] text-lime">
                  Pelanggan
                </p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-lime/15 text-lime">
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 19v-1a4 4 0 0 0-8 0v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
                  </svg>
                </span>
              </div>
              <p className="num mt-2 font-display text-[22px] font-bold leading-none text-lime">
                {numberId(summary.customers)}
              </p>
              <p className="mt-1 text-[9.5px] text-white/50">profil</p>
            </div>
          </div>

          {summary.rowCount > 0 ? (
            <div className="px-5 pb-4">
              <div className="flex items-center justify-between gap-2 text-[9.5px] text-muted">
                <span>Komposisi baris</span>
                <span className="num">
                  {numberId(validShare)}% valid ·{" "}
                  {numberId(summary.discardedCount)} dibuang
                </span>
              </div>
              <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-[#E7E6DE]">
                <div
                  className="h-full bg-forest transition-all"
                  style={{ width: `${validWidth}%` }}
                />
                {summary.discardedCount > 0 ? (
                  <div
                    className="h-full bg-[#E0A061] transition-all"
                    style={{ width: `${discardWidth}%` }}
                  />
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="border-y border-line px-5 py-3">
            <div className="no-scrollbar flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-[#F1EDE3] p-1">
              {[
                { key: "summary" as ResultTab, label: "Ringkasan" },
                {
                  key: "errors" as ResultTab,
                  label: `Error (${summary.errorTotal})`,
                },
                {
                  key: "warnings" as ResultTab,
                  label: `Peringatan (${summary.warningTotal})`,
                },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setResultTab(tab.key)}
                  className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[10.5px] font-semibold transition ${
                    resultTab === tab.key
                      ? "bg-forest text-white shadow-card"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5">
            {resultTab === "summary" ? (
              <div className="rounded-2xl border border-[#D6E2CC] bg-limeSoft/40 p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/75 text-forest">
                    <CheckIcon className="h-3 w-3" />
                  </span>
                  <div>
                    <p className="text-[11.5px] leading-relaxed text-ink">
                      {numberId(summary.validCount)} dari{" "}
                      {numberId(summary.rowCount)} baris berhasil diproses
                      menjadi {numberId(summary.customers)} profil pelanggan.
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-white/75 px-2.5 py-1 text-[10px] font-semibold text-[#2F6B47]">
                        {numberId(summary.validCount)} valid
                      </span>
                      <span className="rounded-full bg-[#F7E3E1] px-2.5 py-1 text-[10px] font-semibold text-[#B42318]">
                        {numberId(summary.errorTotal)} error
                      </span>
                      <span className="rounded-full bg-[#F8E9DA] px-2.5 py-1 text-[10px] font-semibold text-[#A65A1F]">
                        {numberId(summary.warningTotal)} peringatan
                      </span>
                    </div>
                    <p className="mt-2.5 text-[10px] text-muted">
                      Analitik RFM, churn, dan CLV sudah dihitung ulang untuk
                      workspace ini.
                    </p>
                  </div>
                </div>
              </div>
            ) : resultTab === "errors" ? (
              <IssueList
                items={summary.errors}
                counts={summary.errorCounts}
                total={summary.errorTotal}
                tone="error"
              />
            ) : (
              <IssueList
                items={summary.warnings}
                counts={summary.warningCounts}
                total={summary.warningTotal}
                tone="warning"
              />
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
