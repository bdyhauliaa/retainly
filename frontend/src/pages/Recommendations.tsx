import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChurnBadge, SegmentBadge } from "../components/Badges";
import {
  ErrorNote,
  PageHeader,
  Spinner,
  Toast,
} from "../components/Ui";
import { api } from "../lib/api";
import { numberId } from "../lib/format";
import type { RecommendationsResponse } from "../types";

export function Recommendations() {
  const [data, setData] = useState<RecommendationsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [active, setActive] = useState("Semua");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<RecommendationsResponse>("/recommendations")
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, []);

  const segments = useMemo(
    () => (data ? ["Semua", ...data.items.map((item) => item.segment)] : ["Semua"]),
    [data]
  );

  const filtered = useMemo(
    () =>
      data
        ? active === "Semua"
          ? data.items
          : data.items.filter((item) => item.segment === active)
        : [],
    [data, active]
  );

  const handleExport = async (segment: string) => {
    setDownloading(segment);
    setError(null);

    try {
      const safe = segment.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await api.download(
        `/recommendations/export?segment=${encodeURIComponent(segment)}`,
        `retainly-${safe}.csv`
      );
      setToast(`Daftar kontak ${segment} berhasil diunduh.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengekspor");
    } finally {
      setDownloading(null);
    }
  };

  const handleCopy = async (template: string) => {
    try {
      await navigator.clipboard.writeText(template);
      setToast("Template pesan disalin.");
    } catch {
      setError("Browser tidak mengizinkan penyalinan otomatis.");
    }
  };

  if (error && !data) return <ErrorNote message={error} />;
  if (!data) return <Spinner />;

  return (
    <>
      <PageHeader
        title="Rekomendasi"
        description="Aturan pesan siap pakai untuk setiap segmen dan status churn."
        action={
          <span className="rounded-full bg-soft px-3 py-1.5 text-[10.5px] font-semibold text-muted">
            {numberId(data.items.length)} aturan segmen
          </span>
        }
      />

      {error ? (
        <div className="mb-3">
          <ErrorNote message={error} />
        </div>
      ) : null}

      <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto">
        {segments.map((segment) => (
          <button
            key={segment}
            type="button"
            onClick={() => setActive(segment)}
            className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-[10.5px] font-semibold transition ${
              active === segment
                ? "border-royal bg-royal text-white"
                : "border-line bg-white text-muted hover:border-lineStrong hover:text-ink"
            }`}
          >
            {segment}
          </button>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((item) => (
          <div key={item.id} className="card card-hover flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <SegmentBadge segment={item.segment} />
              <span className="text-[10px] text-muted">
                {numberId(item.customers)} pelanggan
              </span>
            </div>

            <h2 className="mt-3 font-display text-[15px] font-bold leading-snug text-ink">
              {item.title}
            </h2>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{item.action}</p>

            <div className="mt-3 rounded-xl border border-line bg-[#F4F1E8] px-3.5 py-3">
              <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-muted">
                Template {item.channel}
              </p>
              <p className="mt-1.5 text-[10.5px] italic leading-relaxed text-[#4F5A51]">
                “{item.template}”
              </p>
            </div>

            <div className="mt-auto flex gap-2 pt-4">
              <button
                type="button"
                className="btn-secondary flex-1"
                onClick={() => handleCopy(item.template)}
              >
                Salin
              </button>
              <button
                type="button"
                className="btn-primary flex-1"
                onClick={() => handleExport(item.segment)}
                disabled={downloading === item.segment || item.customers === 0}
              >
                {downloading === item.segment ? "Menyiapkan…" : "Ekspor kontak"}
              </button>
            </div>
          </div>
        ))}
      </div>

      {data.churnRules.length > 0 ? (
        <div className="mt-7">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-[16px] font-bold text-ink">Aturan churn</h2>
              <p className="mt-0.5 text-[10.5px] text-muted">
                Diprioritaskan di atas aturan segmen saat pelanggan sudah berisiko.
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {data.churnRules.map((rule) => (
              <div key={rule.status} className="card card-hover flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <ChurnBadge status={rule.status} />
                  <span className="text-[10px] text-muted">
                    {numberId(rule.customers)} pelanggan
                  </span>
                </div>

                <h3 className="mt-3 font-display text-[15px] font-bold text-ink">
                  {rule.title}
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{rule.action}</p>

                <div className="mt-3 rounded-xl border border-line bg-[#F4F1E8] px-3.5 py-3">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Template {rule.channel}
                  </p>
                  <p className="mt-1.5 text-[10.5px] italic leading-relaxed text-[#4F5A51]">
                    “{rule.template}”
                  </p>
                </div>

                <div className="mt-auto flex gap-2 pt-4">
                  <button
                    type="button"
                    className="btn-secondary flex-1"
                    onClick={() => handleCopy(rule.template)}
                  >
                    Salin
                  </button>
                  <Link
                    to={`/customers?status=${rule.status}`}
                    className="btn-primary flex-1"
                  >
                    Lihat pelanggan
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {toast ? <Toast message={toast} onClose={() => setToast(null)} /> : null}
    </>
  );
}
