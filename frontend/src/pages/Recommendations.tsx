import { useEffect, useState } from "react";
import { SegmentBadge } from "../components/Badges";
import { ErrorNote, PageHeader, Spinner } from "../components/Ui";
import { api } from "../lib/api";
import { numberId } from "../lib/format";
import type { Recommendation } from "../types";

export function Recommendations() {
  const [items, setItems] = useState<Recommendation[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ items: Recommendation[] }>("/recommendations")
      .then((data) => setItems(data.items))
      .catch((err: Error) => setError(err.message));
  }, []);

  const handleExport = async (segment: string) => {
    setDownloading(segment);
    setError(null);

    try {
      const safe = segment.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await api.download(
        `/recommendations/export?segment=${encodeURIComponent(segment)}`,
        `retainly-${safe}.csv`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengekspor data");
    } finally {
      setDownloading(null);
    }
  };

  if (error && !items) return <ErrorNote message={error} />;
  if (!items) return <Spinner />;

  return (
    <>
      <PageHeader
        title="Rekomendasi retensi"
        description="Setiap segmen punya satu tindakan yang jelas. Unduh daftar kontak dan template pesan untuk dijalankan lewat WhatsApp."
      />

      {error ? (
        <div className="mb-4">
          <ErrorNote message={error} />
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {items.map((item) => (
          <div key={item.id} className="card flex flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SegmentBadge segment={item.segment} />
                <h2 className="mt-2 text-base font-semibold text-slate-900">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-500">
                  {numberId(item.customers)} pelanggan di segmen ini ·{" "}
                  {item.channel}
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Prioritas {item.priority}
              </span>
            </div>

            <p className="mt-3 text-sm text-slate-600">{item.action}</p>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Template pesan
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {item.template}
              </p>
            </div>

            <div className="mt-auto pt-4">
              <button
                type="button"
                className="btn-primary w-full"
                onClick={() => handleExport(item.segment)}
                disabled={downloading === item.segment || item.customers === 0}
              >
                {downloading === item.segment
                  ? "Menyiapkan file…"
                  : "Unduh daftar kontak (CSV)"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
