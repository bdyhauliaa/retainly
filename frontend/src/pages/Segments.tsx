import { useEffect, useState } from "react";
import { ErrorNote, KpiCard, PageHeader, Spinner } from "../components/Ui";
import { api } from "../lib/api";
import { cohortLabel, numberId, percent, rupiah } from "../lib/format";
import type { RetentionResponse, SegmentsResponse } from "../types";

export function Segments() {
  const [segments, setSegments] = useState<SegmentsResponse | null>(null);
  const [retention, setRetention] = useState<RetentionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<SegmentsResponse>("/segments"),
      api.get<RetentionResponse>("/segments/retention"),
    ])
      .then(([segmentData, retentionData]) => {
        setSegments(segmentData);
        setRetention(retentionData);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!segments || !retention) return <Spinner />;

  if (segments.items.length === 0) {
    return (
      <>
        <PageHeader title="Segmen pelanggan" />
        <div className="card px-6 py-14 text-center text-sm text-slate-500">
          Belum ada data. Impor transaksi terlebih dahulu.
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Segmen pelanggan"
        description="Segmentasi RFM dan retensi per kohort. Gunakan halaman ini untuk menentukan siapa yang diprioritaskan minggu ini."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          label="Repeat rate"
          value={percent(retention.repeatRate)}
          hint="Pelanggan dengan minimal 2 order"
          tone="success"
        />
        <KpiCard
          label="Total pelanggan"
          value={numberId(retention.totalCustomers)}
        />
        <KpiCard
          label="Segmen aktif"
          value={numberId(segments.items.length)}
          hint="Champions, Loyal, Potential, At Risk, Hibernating"
        />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {segments.items.map((row) => (
          <div key={row.segment} className="card p-5">
            <div>
              <p className="text-sm font-semibold text-slate-900">{row.segment}</p>
              <p className="text-xs text-slate-500">
                {numberId(row.customers)} pelanggan · {percent(row.share, 0)} dari total
              </p>
            </div>

            <div className="mt-4 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Kontribusi pendapatan</span>
                <span className="font-semibold">{percent(row.revenueShare, 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>Rata-rata CLV</span>
                <span className="font-semibold">{rupiah(row.avgClv)}</span>
              </div>
              <div className="flex justify-between">
                <span>Rata-rata order</span>
                <span className="font-semibold">{row.avgOrders.toFixed(1)}×</span>
              </div>
              <div className="flex justify-between">
                <span>Rata-rata hari sejak order</span>
                <span className="font-semibold">
                  {numberId(Math.round(row.avgDaysSince))} hari
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card mt-6 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Retensi per kohort
          </h2>
          <p className="text-xs text-slate-500">
            Persentase pelanggan dari bulan pertama yang masih bertransaksi di bulan
            berikutnya.
          </p>
        </div>

        {retention.cohorts.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            Data belum cukup untuk membentuk kohort.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="th">Kohort</th>
                  <th className="th">Pelanggan</th>
                  {Array.from({ length: 12 }).map((_, index) => (
                    <th key={index} className="th text-center">
                      M{index}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {retention.cohorts.map((row) => (
                  <tr key={row.cohort}>
                    <td className="td whitespace-nowrap font-medium">
                      {cohortLabel(row.cohort)}
                    </td>
                    <td className="td">{numberId(row.size)}</td>
                    {row.months.map((month) => (
                      <td
                        key={month.offset}
                        className="px-1 py-1 text-center"
                        style={{
                          background: `rgba(79, 70, 229, ${Math.min(0.85, month.rate * 0.9)})`,
                          color: month.rate > 0.45 ? "#fff" : "#334155",
                        }}
                      >
                        {month.retained > 0 ? percent(month.rate, 0) : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
