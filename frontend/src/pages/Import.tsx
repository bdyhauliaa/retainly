import { useCallback, useRef, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { ErrorNote, PageHeader } from "../components/Ui";
import { api } from "../lib/api";
import { numberId, shortDate } from "../lib/format";
import type { ImportSummary } from "../types";

export function Import() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  const pickFile = (next: File | null) => {
    setError(null);
    setSummary(null);
    setFile(next);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah file");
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

  return (
    <>
      <PageHeader
        title="Impor data transaksi"
        description="Unggah file CSV berisi riwayat transaksi. Retainly akan membersihkan data, menghitung RFM, churn, dan CLV secara otomatis."
        action={
          <button type="button" className="btn-secondary" onClick={handleTemplate}>
            Unduh template CSV
          </button>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <label
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-14 text-center transition ${
              dragging
                ? "border-brand-500 bg-brand-50"
                : "border-slate-300 bg-white hover:border-brand-400"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
            />
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"
                />
              </svg>
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {file ? file.name : "Tarik file CSV ke sini, atau klik untuk memilih"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Maksimal 20 MB. Kolom wajib: order_id, order_date, customer_id, total.
              </p>
            </div>
            {file ? (
              <p className="text-xs text-slate-500">
                {(file.size / 1024).toFixed(0)} KB siap diunggah
              </p>
            ) : null}
          </label>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              className="btn-primary"
              onClick={handleUpload}
              disabled={!file || loading}
            >
              {loading ? "Mengolah data…" : "Unggah dan proses"}
            </button>
            {file ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => pickFile(null)}
                disabled={loading}
              >
                Batal
              </button>
            ) : null}
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Catatan: unggahan baru akan <strong>menggantikan</strong> seluruh data
            transaksi di workspace ini.
          </p>
        </div>

        <aside className="card h-fit p-5">
          <h2 className="text-sm font-semibold text-slate-900">Format kolom</h2>
          <p className="mt-1 text-xs text-slate-500">
            Hanya empat kolom pertama yang wajib.
          </p>
          <ul className="mt-4 space-y-2 text-xs text-slate-600">
            {[
              ["order_id", "wajib", "ID unik pesanan"],
              ["order_date", "wajib", "YYYY-MM-DD atau DD/MM/YYYY"],
              ["customer_id", "wajib", "ID unik pelanggan"],
              ["total", "wajib", "Nilai transaksi (Rp)"],
              ["customer_name", "opsional", "Nama pelanggan"],
              ["phone", "opsional", "Nomor WhatsApp"],
              ["product", "opsional", "Nama produk"],
              ["qty", "opsional", "Jumlah item"],
              ["channel", "opsional", "Shopee/TikTok Shop/dll"],
              ["status", "opsional", "completed/cancelled/returned"],
            ].map(([name, level, description]) => (
              <li key={name} className="flex items-start justify-between gap-3">
                <div>
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">
                    {name}
                  </code>
                  <p className="mt-0.5 text-[11px] text-slate-400">{description}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    level === "wajib"
                      ? "bg-rose-50 text-rose-600"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {level}
                </span>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {summary ? (
        <div className="card mt-6 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Impor selesai — {summary.filename}
              </h2>
              <p className="text-xs text-slate-500">
                Tanggal acuan analisis: {shortDate(summary.referenceDate)}
              </p>
            </div>
            <Link to="/" className="btn-primary">
              Lihat dashboard
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            {[
              ["Baris dibaca", summary.rowCount],
              ["Baris valid", summary.validCount],
              ["Dibuang", summary.discardedCount],
              ["Pelanggan", summary.customers],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-lg bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {numberId(Number(value))}
                </p>
              </div>
            ))}
          </div>

          {summary.errors.length > 0 ? (
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-600">
                Contoh baris yang dibuang
              </p>
              <div className="mt-2 max-h-40 overflow-auto rounded-lg border border-slate-200">
                <table className="min-w-full text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-slate-500">
                        Baris
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-500">
                        Alasan
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.errors.map((row) => (
                      <tr key={`${row.row}-${row.reason}`}>
                        <td className="px-3 py-1.5 text-slate-600">{row.row}</td>
                        <td className="px-3 py-1.5 text-slate-600">{row.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
