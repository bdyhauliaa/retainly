import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SegmentBadge } from "../components/Badges";
import { ErrorNote, KpiCard, PageHeader, Spinner } from "../components/Ui";
import { api } from "../lib/api";
import { numberId, rupiah } from "../lib/format";
import type { ClvResponse } from "../types";

export function Clv() {
  const [data, setData] = useState<ClvResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<ClvResponse>("/clv")
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!data) return <Spinner />;

  return (
    <>
      <PageHeader
        title="Nilai pelanggan"
        description="Customer Lifetime Value (estimasi) membantu menentukan siapa yang layak dipertahankan dan siapa yang cukup diingatkan sekali."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Rata-rata CLV" value={rupiah(data.average)} />
        <KpiCard label="Median CLV" value={rupiah(data.median)} />
        <KpiCard label="Jumlah pelanggan" value={numberId(data.total)} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900">Distribusi CLV</h2>
          <p className="text-xs text-slate-500">
            Seberapa banyak pelanggan di tiap rentang nilai.
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.buckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={60}
                  stroke="#94A3B8"
                />
                <YAxis tick={{ fontSize: 11 }} stroke="#94A3B8" />
                <Tooltip formatter={(value) => numberId(Number(value))} />
                <Bar
                  dataKey="count"
                  fill="#6366F1"
                  radius={[4, 4, 0, 0]}
                  name="Pelanggan"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Pelanggan bernilai tertinggi
          </h2>
          <p className="text-xs text-slate-500">
            Prioritaskan mereka untuk program loyalitas.
          </p>
          <div className="mt-4 divide-y divide-slate-100">
            {data.top.map((row, index) => (
              <div key={row.id} className="flex items-center gap-3 py-2.5">
                <span className="w-5 text-xs font-semibold text-slate-400">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/customers/${row.id}`}
                    className="block truncate text-sm font-medium text-slate-800 hover:text-brand-600"
                  >
                    {row.name ?? row.externalId}
                  </Link>
                  <p className="text-[11px] text-slate-400">
                    {numberId(row.ordersCount)} order · {rupiah(row.totalSpend)}
                  </p>
                </div>
                <SegmentBadge segment={row.segment} />
                <span className="w-28 text-right text-sm font-semibold text-slate-800">
                  {rupiah(row.clvEstimate)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
