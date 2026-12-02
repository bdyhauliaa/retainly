import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SegmentBadge } from "../components/Badges";
import {
  EmptyState,
  ErrorNote,
  KpiCard,
  PageHeader,
  Spinner,
} from "../components/Ui";
import { api } from "../lib/api";
import {
  compactRupiah,
  monthLabel,
  numberId,
  percent,
  rupiah,
} from "../lib/format";
import type { DashboardSummary } from "../types";

export function Dashboard() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<DashboardSummary>("/dashboard/summary")
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!data) return <Spinner />;

  if (data.kpi.customers === 0) {
    return (
      <>
        <PageHeader
          title="Dashboard"
          description="Ringkasan kondisi retensi toko Anda."
        />
        <EmptyState
          title="Belum ada data pelanggan"
          description="Unggah file transaksi CSV untuk melihat segmen pelanggan, risiko churn, dan rekomendasi retensi."
          action={
            <Link to="/import" className="btn-primary mt-2">
              Impor data transaksi
            </Link>
          }
        />
      </>
    );
  }

  const revenueData = data.revenueByMonth.map((row) => ({
    ...row,
    label: monthLabel(row.month),
  }));

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Gambaran umum retensi toko Anda berdasarkan transaksi terakhir."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total pelanggan"
          value={numberId(data.kpi.customers)}
          hint={`Rata-rata ${data.kpi.avgOrders.toFixed(1)} order per pelanggan`}
        />
        <KpiCard
          label="Repeat rate"
          value={percent(data.kpi.repeatRate)}
          hint="Pelanggan dengan 2 order atau lebih"
          tone="success"
        />
        <KpiCard
          label="Total pendapatan"
          value={compactRupiah(data.kpi.revenue)}
          hint={rupiah(data.kpi.revenue)}
        />
        <KpiCard
          label="Pelanggan berisiko"
          value={numberId(data.kpi.atRisk)}
          hint={`${numberId(data.kpi.churn)} sudah churn`}
          tone="warning"
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-baseline justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Pendapatan per bulan
              </h2>
              <p className="text-xs text-slate-500">12 bulan terakhir</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94A3B8" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="#94A3B8"
                  tickFormatter={(value) => compactRupiah(Number(value))}
                  width={70}
                />
                <Tooltip
                  formatter={(value) => rupiah(Number(value))}
                  labelStyle={{ fontSize: 12 }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  dot={false}
                  name="Pendapatan"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900">Sebaran segmen</h2>
          <p className="text-xs text-slate-500">Jumlah pelanggan per segmen</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.segmentDistribution.map((row) => ({
                  ...row,
                  short: row.segment === "Hibernating" ? "Hibern." : row.segment,
                }))}
                layout="vertical"
                margin={{ left: 4, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94A3B8" />
                <YAxis
                  type="category"
                  dataKey="short"
                  width={72}
                  tick={{ fontSize: 11 }}
                  stroke="#94A3B8"
                />
                <Tooltip formatter={(value) => numberId(Number(value))} />
                <Bar dataKey="customers" fill="#6366F1" radius={[0, 4, 4, 0]} name="Pelanggan" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-6 card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Pelanggan berisiko dengan nilai tertinggi
            </h2>
            <p className="text-xs text-slate-500">
              Prioritas win-back minggu ini — status berisiko dihitung dari jeda
              pembelian, bukan dari segmen RFM.
            </p>
          </div>
          <Link to="/customers?status=at-risk" className="text-xs font-semibold text-brand-600">
            Lihat semua
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Pelanggan</th>
                <th className="th">Segmen</th>
                <th className="th">Hari sejak order</th>
                <th className="th">Total belanja</th>
                <th className="th">Estimasi CLV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.topAtRisk.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="td">
                    <Link
                      to={`/customers/${row.id}`}
                      className="font-medium text-slate-900 hover:text-brand-600"
                    >
                      {row.name ?? row.externalId}
                    </Link>
                    <p className="text-xs text-slate-400">{row.externalId}</p>
                  </td>
                  <td className="td">
                    <SegmentBadge segment={row.segment} />
                  </td>
                  <td className="td">{numberId(row.daysSinceLast)} hari</td>
                  <td className="td">{rupiah(row.totalSpend)}</td>
                  <td className="td">{rupiah(row.clvEstimate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
