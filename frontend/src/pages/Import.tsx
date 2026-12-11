import { useCallback, useRef, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { ErrorNote, PageHeader } from "../components/Ui";
import { api } from "../lib/api";
import { numberId, shortDate } from "../lib/format";
import type { ImportSummary } from "../types";

type ResultTab = "summary" | "errors" | "warnings";

const STEPS = [
  { title: "Unggah", description: "Pilih file CSV" },
  { title: "Proses", description: "Bersihkan & hitung" },
  { title: "Hasil", description: "Tinjau ringkasan" },
];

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
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [resultTab, setResultTab] = useState<ResultTab>("summary");

  const pickFile = (next: File | null) => {
    setError(null);
    setSummary(null);
    setFile(next);
    setResultTab("summary");
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files?.[0] ?? null;
    if (dropped) pickFile(dropped);
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    try {
      const form = new FormData();
      form.append("file", file);
      const result = await api.upload<ImportSummary>("/uploads", form);
      setSummary(result);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setResultTab(
        result.errorTotal > 0 ? "errors" : result.warningTotal > 0 ? "warnings" : "summary"
      );
    } catch (err) {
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

  const currentStep = summary ? 2 : loading ? 1 : 0;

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

      {error ? <ErrorNote message={error} /> : null}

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
              disabled={!file || loading}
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
            <span className="ml-auto text-[10px] text-muted">
              Data lama akan diganti oleh berkas baru.
            </span>
          </div>
        </div>

        <div className="card p-5">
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
