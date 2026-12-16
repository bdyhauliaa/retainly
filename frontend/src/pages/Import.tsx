import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { ErrorNote, PageHeader } from "../components/Ui";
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

const STEPS = [
  { title: "Pilih file", description: "Unggah CSV" },
  { title: "Pemetaan", description: "Cocokkan kolom" },
  { title: "Hasil", description: "Tinjau ringkasan" },
];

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
      <p className="py-8 text-center text-[11px] text-muted">
        Tidak ada {tone === "error" ? "error" : "peringatan"} pada file ini.
      </p>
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

  const currentStep = summary ? 2 : file ? 1 : 0;

  return (
    <>
      <PageHeader
        title="Impor data"
        description="Unggah riwayat transaksi; Retainly akan membersihkan data dan menghitung analitik."
        action={
          <button type="button" className="btn-secondary" onClick={handleTemplate}>
            Template CSV
          </button>
        }
      />

      {billing && currentPlan ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-white/70 px-4 py-3 text-[10.5px] text-muted">
          <span>
            Paket aktif{" "}
            <strong className="font-semibold text-ink">{currentPlan.name}</strong>{" "}
            · batas {numberId(currentPlan.maxCustomers)} pelanggan ·{" "}
            {currentPlan.maxUploadsPerMonth === null
              ? `unggah CSV tak dibatasi (${numberId(billing.usage.uploadsThisMonth)} unggahan bulan ini)`
              : `${numberId(billing.usage.uploadsThisMonth)} / ${numberId(currentPlan.maxUploadsPerMonth)} unggahan bulan ini`}
          </span>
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

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white/70 px-4 py-3">
        {STEPS.map((step, index) => {
          const done = index < currentStep;
          const active = index === currentStep;
          return (
            <div key={step.title} className="flex items-center gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ${
                    done
                      ? "bg-ok text-white"
                      : active
                        ? "bg-royal text-white"
                        : "bg-soft text-muted"
                  }`}
                >
                  {done ? "✓" : index + 1}
                </span>
                <div>
                  <p className={`text-[11px] font-semibold ${active || done ? "text-ink" : "text-muted"}`}>
                    {step.title}
                  </p>
                  <p className="text-[9.5px] text-muted">{step.description}</p>
                </div>
              </div>
              {index < STEPS.length - 1 ? (
                <span className={`mx-1 h-px w-8 sm:w-16 ${done ? "bg-ok/40" : "bg-line"}`} />
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <div className="card p-5">
          <label
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center transition ${
              dragging
                ? "border-royal bg-royalSoft"
                : "border-[#D5D0C2] bg-[#F4F1E8] hover:border-royal/40 hover:bg-royalSoft/40"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
            />
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-royal shadow-card">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
              </svg>
            </span>
            <div>
              <span className="text-[13px] font-semibold text-ink">
                {file ? file.name : "Letakkan CSV di sini"}
              </span>
              <p className="mt-1 text-[10.5px] text-muted">
                atau klik untuk memilih file · maksimal 20 MB
              </p>
            </div>
            {file ? (
              <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-muted">
                {(file.size / 1024).toFixed(1)} KB
              </span>
            ) : null}
          </label>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-primary"
              onClick={handleUpload}
              disabled={!file || loading || !mappingComplete}
            >
              {loading ? "Memproses…" : "Unggah dan proses"}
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

        <div className="card p-5">
          {preview ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-[14px] font-bold text-ink">
                    Pemetaan kolom
                  </h2>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                    Cocokkan header CSV ke kolom Retainly. Kolom yang tidak dipakai
                    akan diabaikan.
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    mappingComplete
                      ? "bg-[#E7F0DF] text-[#2F6B47]"
                      : "bg-[#F7E3E1] text-[#B42318]"
                  }`}
                >
                  {mappingComplete ? "Lengkap" : "Belum lengkap"}
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {REQUIRED_FIELDS.map((field) => (
                  <div key={field}>
                    <label className="label" htmlFor={`map-${field}`}>
                      {FIELD_LABELS[field]} *
                    </label>
                    <select
                      id={`map-${field}`}
                      className="input"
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

              <details className="mt-3">
                <summary className="cursor-pointer text-[10.5px] font-semibold text-muted">
                  Kolom opsional
                </summary>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {OPTIONAL_FIELDS.map((field) => (
                    <div key={field}>
                      <label className="label" htmlFor={`map-${field}`}>
                        {FIELD_LABELS[field]}
                      </label>
                      <select
                        id={`map-${field}`}
                        className="input"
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
                <p className="mt-3 text-[10px] font-medium text-[#B42318]">
                  Satu kolom CSV dipakai untuk lebih dari satu field. Pilih kolom
                  yang berbeda.
                </p>
              ) : null}

              <div className="mt-4">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Preview 5 baris
                </p>
                <div className="mt-2 max-h-48 overflow-auto rounded-xl border border-line">
                  <table className="min-w-full text-[9.5px]">
                    <thead className="sticky top-0 bg-[#F4F1E8]">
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
                        <tr key={rowIndex}>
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
              <h2 className="font-display text-[14px] font-bold text-ink">Format file</h2>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                Gunakan header kolom berikut. Nama kolom tambahan akan diabaikan.
              </p>

              <h3 className="mt-4 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                Wajib
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {["order_id", "order_date", "customer_id", "total"].map((column) => (
                  <span
                    key={column}
                    className="rounded-full bg-[#F8E9DA] px-2.5 py-1 text-[10px] font-semibold text-[#A65A1F]"
                  >
                    {column}
                  </span>
                ))}
              </div>

              <h3 className="mt-4 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                Opsional
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {["customer_name", "phone", "product", "channel", "status"].map((column) => (
                  <span
                    key={column}
                    className="rounded-full bg-[#E7E6DE] px-2.5 py-1 text-[10px] font-medium text-[#58645A]"
                  >
                    {column}
                  </span>
                ))}
              </div>

              <div className="mt-5 rounded-xl border border-line bg-[#F4F1E8] p-3.5">
                <p className="text-[10px] font-semibold text-ink">Tips</p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted">
                  Tanggal menerima format YYYY-MM-DD atau DD/MM/YYYY. Nominal boleh berupa
                  angka dengan pemisah ribuan dan awalan Rp. Baris tidak valid akan
                  dilaporkan, baris valid tetap diproses.
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {summary ? (
        <div className="card mt-3 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h2 className="font-display text-[14px] font-bold text-ink">
                {summary.filename}
              </h2>
              <p className="mt-0.5 text-[10.5px] text-muted">
                Referensi data · {shortDate(summary.referenceDate)}
              </p>
            </div>
            <Link to="/" className="btn-primary">
              Lihat ringkasan
            </Link>
          </div>

          <div className="grid gap-3 px-5 py-4 sm:grid-cols-4">
            {[
              ["Dibaca", summary.rowCount, "baris"],
              ["Valid", summary.validCount, "baris"],
              ["Dibuang", summary.discardedCount, "baris"],
              ["Pelanggan", summary.customers, "profil"],
            ].map(([label, value, unit]) => (
              <div key={String(label)} className="rounded-xl border border-line bg-[#F4F1E8] px-3.5 py-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-muted">
                  {label}
                </p>
                <p className="num mt-1 font-display text-[20px] font-bold text-ink">
                  {numberId(Number(value))}
                </p>
                <p className="text-[9.5px] text-muted">{unit}</p>
              </div>
            ))}
          </div>

          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line px-5">
            {[
              { key: "summary" as ResultTab, label: "Ringkasan" },
              { key: "errors" as ResultTab, label: `Error (${summary.errorTotal})` },
              { key: "warnings" as ResultTab, label: `Peringatan (${summary.warningTotal})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setResultTab(tab.key)}
                className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-[11px] font-semibold transition ${
                  resultTab === tab.key
                    ? "border-royal text-royal"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5">
            {resultTab === "summary" ? (
              <div className="space-y-3">
                <p className="text-[11.5px] leading-relaxed text-ink">
                  {numberId(summary.validCount)} dari {numberId(summary.rowCount)} baris berhasil
                  diproses menjadi {numberId(summary.customers)} profil pelanggan.
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-[#E7F0DF] px-2.5 py-1 text-[10px] font-semibold text-[#2F6B47]">
                    {numberId(summary.validCount)} valid
                  </span>
                  <span className="rounded-full bg-[#F7E3E1] px-2.5 py-1 text-[10px] font-semibold text-[#B42318]">
                    {numberId(summary.errorTotal)} error
                  </span>
                  <span className="rounded-full bg-[#F8E9DA] px-2.5 py-1 text-[10px] font-semibold text-[#A65A1F]">
                    {numberId(summary.warningTotal)} peringatan
                  </span>
                </div>
                <p className="text-[10px] text-muted">
                  Analitik RFM, churn, dan CLV sudah dihitung ulang untuk workspace ini.
                </p>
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
