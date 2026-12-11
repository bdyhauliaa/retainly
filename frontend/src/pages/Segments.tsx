import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SegmentBadge } from "../components/Badges";
import { ErrorNote, KpiCard, PageHeader, Spinner } from "../components/Ui";
import { api } from "../lib/api";
import { cohortLabel, compactRupiah, monthLabel, numberId, percent } from "../lib/format";
import type { RfmMatrix, RetentionResponse, SegmentsResponse } from "../types";

const BAR_COLORS: Record<string, string> = {
  Champions: "#3C7A54",
  Loyal: "#2F5D45",
  Potential: "#7A9A5A",
  New: "#4E6B57",
  "At Risk": "#D9772F",
  Hibernating: "#8A9289",
};

const STRATEGY: Record<string, string> = {
  Champions: "VIP & referral",
  Loyal: "Cross-sell",
  Potential: "Order kedua",
  New: "Onboarding",
  "At Risk": "Win-back",
  Hibernating: "Reaktivasi",
};

export function Segments() {
  const [segments, setSegments] = useState<SegmentsResponse | null>(null);
  const [retention, setRetention] = useState<RetentionResponse | null>(null);
  const [matrix, setMatrix] = useState<RfmMatrix | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<SegmentsResponse>("/segments"),
      api.get<RetentionResponse>("/segments/retention"),
      api.get<RfmMatrix>("/segments/rfm-matrix"),
    ])
      .then(([segmentData, retentionData, matrixData]) => {
        setSegments(segmentData);
        setRetention(retentionData);
        setMatrix(matrixData);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!segments || !retention || !matrix) return <Spinner />;

  const totalCustomers = segments.totals.customers || 1;
  const totalRevenue = segments.totals.revenue || 1;
  const avgRecency =
    segments.items.reduce((sum, row) => sum + row.avgDaysSince * row.customers, 0) /
    totalCustomers;
  const avgFrequency =
    segments.items.reduce((sum, row) => sum + row.avgOrders * row.customers, 0) /
    totalCustomers;
  const maxCustomers = Math.max(...segments.items.map((row) => row.customers), 1);

  const retentionData = retention.monthlyRetention.map((row) => ({
    label: monthLabel(row.month),
    rate: Math.round(row.rate * 1000) / 10,
    retained: row.retained,
    eligible: row.eligible,
  }));

  const cellByKey = new Map(
    matrix.cells.map((cell) => [`${cell.r}:${cell.f}`, cell])
  );
  const maxCell = Math.max(...matrix.cells.map((cell) => cell.customers), 1);
  const maxCohortMonths = Math.max(
    0,
    ...retention.cohorts.map((row) => row.months.length)
  );

  return (
    <>
      <PageHeader
        title="Segmentasi"
        description="Pahami komposisi pelanggan, nilai tiap segmen, dan retensi dari waktu ke waktu."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <KpiCard
          label="Recency"
          value={`${numberId(Math.round(avgRecency))} hari`}
          hint="Rata-rata sejak order terakhir"
        />
        <KpiCard
          label="Frequency"
          value={avgFrequency.toFixed(2)}
          hint="Rata-rata order per pelanggan"
          tone="info"
        />
        <KpiCard
          label="Monetary"
          value={`Rp${Math.round(totalRevenue / totalCustomers / 1000)} rb`}
          hint="Rata-rata belanja per pelanggan"
          tone="success"
        />
      </div>

      <div className="mt-2.5 grid gap-2.5 lg:grid-cols-2">
        <div className="card p-4">
          <h2 className="font-display text-xs font-bold text-ink">Pelanggan</h2>
          <div className="mt-3 space-y-2.5">
            {segments.items.map((row) => (
              <div key={row.segment} className="flex items-center gap-2.5">
                <span className="w-[78px] shrink-0 text-[10px] text-[#4F5A51]">
                  {row.segment}
                </span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E9E5D9]">
                  <span
                    className="block h-1.5 rounded-full"
                    style={{
                      width: `${(row.customers / maxCustomers) * 100}%`,
                      background: BAR_COLORS[row.segment] ?? "#8A9289",
                    }}
                  />
                </span>
                <span className="num w-8 text-right text-[10.5px] font-semibold">
                  {numberId(row.customers)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-4">
          <h2 className="font-display text-xs font-bold text-ink">Pendapatan</h2>
          <div className="mt-3 space-y-2.5">
            {segments.items.map((row) => (
              <div key={row.segment} className="flex items-center gap-2.5">
                <span className="w-[78px] shrink-0 text-[10px] text-[#4F5A51]">
                  {row.segment}
                </span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E9E5D9]">
                  <span
                    className="block h-1.5 rounded-full"
                    style={{
                      width: `${row.revenueShare * 100}%`,
                      background: BAR_COLORS[row.segment] ?? "#8A9289",
                    }}
                  />
                </span>
                <span className="num w-9 text-right text-[10.5px] font-semibold">
                  {percent(row.revenueShare, 0)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card mt-2.5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="border-b border-line bg-[#F4F1E8]">
              <tr>
                <th className="th">Segmen</th>
                <th className="th text-right">Pelanggan</th>
                <th className="th text-right">Porsi</th>
                <th className="th text-right">Rata-rata belanja</th>
                <th className="th text-right">Frekuensi</th>
                <th className="th">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E3D7]">
              {segments.items.map((row) => (
                <tr key={row.segment} className="hover:bg-[#F4F1E8]">
                  <td className="td">
                    <SegmentBadge segment={row.segment} />
                  </td>
                  <td className="td num text-right">{numberId(row.customers)}</td>
                  <td className="td num text-right">{percent(row.share, 1)}</td>
                  <td className="td num text-right">
                    Rp{numberId(Math.round(row.revenue / Math.max(1, row.customers)))}
                  </td>
                  <td className="td num text-right">{row.avgOrders.toFixed(1)}×</td>
                  <td className="td text-muted">{STRATEGY[row.segment] ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-2.5 grid gap-2.5 lg:grid-cols-2">
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xs font-bold text-ink">
              Retensi bulanan
            </h2>
            <span className="text-[10px] text-muted">
              {percent(retention.repeatRate)} repeat · {retention.periodMonths} bulan
            </span>
          </div>
          {retentionData.length === 0 ? (
            <p className="py-10 text-center text-[10.5px] text-muted">
              Belum ada data retensi bulanan.
            </p>
          ) : (
            <div className="mt-4 h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={retentionData} margin={{ left: 0, right: 4, top: 6, bottom: 0 }}>
                  <defs>
                    <linearGradient id="retentionFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2F5D45" stopOpacity={0.26} />
                      <stop offset="100%" stopColor="#2F5D45" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#E9E5D9" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 9.5, fill: "#6F7A71" }}
                    axisLine={false}
                    tickLine={false}
                    dy={5}
                  />
                  <YAxis
                    tick={{ fontSize: 9.5, fill: "#6F7A71" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) => `${value}%`}
                    width={34}
                  />
                  <Tooltip
                    formatter={(value, _name, item) => [
                      `${Number(value).toFixed(1)}%`,
                      `${item?.payload?.retained ?? 0} dari ${item?.payload?.eligible ?? 0}`,
                    ]}
                    contentStyle={{
                      fontSize: 11,
                      borderRadius: 10,
                      border: "1px solid #DCD7CA",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="rate"
                    stroke="#2F5D45"
                    strokeWidth={2.3}
                    fill="url(#retentionFill)"
                    activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-2 text-[10px] text-muted">
            Persentase pelanggan aktif bulan sebelumnya yang kembali order.
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xs font-bold text-ink">Matriks RFM</h2>
            <span className="text-[10px] text-muted">
              {numberId(matrix.totals.customers)} pelanggan ·{" "}
              {compactRupiah(matrix.totals.revenue)}
            </span>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-center">
              <thead>
                <tr>
                  <th className="th text-center">R\F</th>
                  {[1, 2, 3, 4, 5].map((f) => (
                    <th key={f} className="th text-center">
                      F{f}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[5, 4, 3, 2, 1].map((r) => (
                  <tr key={r}>
                    <td className="td whitespace-nowrap text-center text-[10px] font-semibold text-muted">
                      R{r}
                    </td>
                    {[1, 2, 3, 4, 5].map((f) => {
                      const cell = cellByKey.get(`${r}:${f}`);
                      const customers = cell?.customers ?? 0;
                      const alpha = Math.min(
                        0.85,
                        customers > 0 ? 0.08 + (customers / maxCell) * 0.77 : 0
                      );

                      return (
                        <td key={f} className="px-0.5 py-0.5">
                          <div
                            title={
                              cell
                                ? `${customers} pelanggan · ${compactRupiah(cell.revenue)}`
                                : "Tidak ada pelanggan"
                            }
                            className="flex h-9 items-center justify-center rounded-md text-[10px] font-semibold"
                            style={{
                              background:
                                customers > 0
                                  ? `rgba(36, 66, 47, ${alpha})`
                                  : "#EFEBE1",
                              color:
                                alpha > 0.45
                                  ? "#fff"
                                  : customers > 0
                                    ? "#2F5D45"
                                    : "#B7BFAF",
                            }}
                          >
                            {customers > 0 ? numberId(customers) : "·"}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[10px] text-muted">
            Jumlah pelanggan per kombinasi skor Recency dan Frequency.
          </p>
          <div className="mt-3 flex items-center gap-2 border-t border-line pt-2.5">
            <span className="text-[9px] text-muted">Sedikit</span>
            <span className="h-1.5 flex-1 rounded-full bg-gradient-to-r from-[#E6EFDD] via-[#A9C88A] to-[#2F5D45]" />
            <span className="text-[9px] text-muted">Banyak</span>
          </div>
        </div>
      </div>

      <div className="card mt-2.5 overflow-hidden">
        <div className="px-4 py-3">
          <h2 className="font-display text-xs font-bold text-ink">Retensi kohort</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-center">
            <thead className="border-y border-line bg-[#F4F1E8]">
              <tr>
                <th className="th">Kohort</th>
                <th className="th text-center">N</th>
                {Array.from({ length: maxCohortMonths }).map((_, index) => (
                  <th key={index} className="th text-center">
                    M{index}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {retention.cohorts.map((row) => (
                <tr key={row.cohort}>
                  <td className="td whitespace-nowrap text-left font-medium">
                    {cohortLabel(row.cohort)}
                  </td>
                  <td className="td num">{numberId(row.size)}</td>
                  {Array.from({ length: maxCohortMonths }).map((_, index) => {
                    const month = row.months[index];
                    return (
                      <td
                        key={index}
                        className="px-0.5 py-1 text-[10px]"
                        style={{
                          background: month
                            ? `rgba(36, 66, 47, ${Math.min(0.85, month.rate)})`
                            : "transparent",
                          color: month && month.rate > 0.5 ? "#fff" : "#4F5A51",
                        }}
                      >
                        {month
                          ? month.retained > 0
                            ? Math.round(month.rate * 100)
                            : "—"
                          : ""}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
