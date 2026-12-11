import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import {
  Avatar,
  EmptyState,
  ErrorNote,
  KpiCard,
  PageHeader,
  Spinner,
} from "../components/Ui";
import { api } from "../lib/api";
import { compactRupiah, numberId, percent } from "../lib/format";
import type { ChurnRiskCustomer, ChurnSummary } from "../types";

const STATUS_COLORS = {
  active: "#3C7A54",
  atRisk: "#D9772F",
  churn: "#B42318",
};

const IconAlert = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.3 3.9 2.4 17.4A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z" />
  </svg>
);

const IconChurn = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M18 6 6 18M6 6l12 12" />
  </svg>
);

const IconActive = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
  </svg>
);

const IconGauge = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l4-4M4.9 19a9 9 0 1 1 14.2 0" />
  </svg>
);

function RiskTable({
  title,
  rows,
}: {
  title: string;
  rows: ChurnRiskCustomer[];
}) {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4">
        <h2 className="font-display text-[14px] font-bold text-ink">{title}</h2>
        <span className="rounded-full bg-soft px-2.5 py-1 text-[10px] font-semibold text-muted">
          {numberId(rows.length)} pelanggan
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="border-y border-line bg-[#F4F1E8]">
            <tr>
              <th className="th">Pelanggan</th>
              <th className="th text-right">Hari</th>
              <th className="th text-right">Belanja</th>
              <th className="th text-right">CLV</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7E3D7]">
            {rows.map((row) => (
              <tr key={row.id} className="group transition hover:bg-[#F4F1E8]">
                <td className="td">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={row.name ?? row.externalId} />
                    <div className="min-w-0">
                      <Link
                        to={`/customers/${row.id}`}
                        className="block truncate font-semibold text-ink transition group-hover:text-royal"
                      >
                        {row.name ?? row.externalId}
                      </Link>
                      <p className="text-[10px] text-[#8A9289]">{row.externalId}</p>
                    </div>
                  </div>
                </td>
                <td className="td text-right">
                  <span className="inline-flex rounded-full bg-soft px-2 py-0.5 text-[10px] font-semibold text-muted">
                    {numberId(row.daysSinceLast)} hari
                  </span>
                </td>
                <td className="td num text-right font-medium">
                  {compactRupiah(row.totalSpend)}
                </td>
                <td className="td num text-right text-muted">
                  {compactRupiah(row.clvEstimate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Churn() {
  const [data, setData] = useState<ChurnSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<ChurnSummary>("/churn/summary")
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!data) return <Spinner />;

  const total = data.status.total || 1;
  const donut = [
    { name: "Aktif", value: data.status.active, color: STATUS_COLORS.active },
    { name: "Berisiko", value: data.status.atRisk, color: STATUS_COLORS.atRisk },
    { name: "Churn", value: data.status.churn, color: STATUS_COLORS.churn },
  ];
  const riskColor =
    data.rates.risk >= 0.7 ? "#B42318" : data.rates.risk >= 0.5 ? "#D9772F" : "#3C7A54";
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * data.rates.risk;

  return (
    <>
      <PageHeader
        title="Risiko churn"
        description="Lihat pelanggan yang perlu ditangani sebelum benar-benar berhenti order."
        action={
          <Link to="/recommendations" className="btn-primary">
            Lihat rekomendasi
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Berisiko"
          value={numberId(data.status.atRisk)}
          tone="warning"
          icon={<IconAlert />}
          hint={`${percent(data.rates.atRisk)} dari seluruh pelanggan`}
        />
        <KpiCard
          label="Churn"
          value={numberId(data.status.churn)}
          icon={<IconChurn />}
          hint={`${percent(data.rates.churn)} sudah berhenti order`}
        />
        <KpiCard
          label="Aktif"
          value={numberId(data.status.active)}
          tone="success"
          icon={<IconActive />}
          hint={`${percent(data.status.active / total)} masih aktif`}
        />
        <KpiCard
          label="Tingkat risiko"
          value={percent(data.rates.risk)}
          tone="warning"
          icon={<IconGauge />}
          hint="Berisiko + sudah churn"
        />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="card p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-[14px] font-bold text-ink">Status pelanggan</h2>
              <p className="mt-0.5 text-[10.5px] text-muted">{numberId(data.status.total)} pelanggan</p>
            </div>
            <span className="rounded-full bg-soft px-2.5 py-1 text-[10px] font-semibold text-muted">
              {data.thresholdMultiplier}× interval
            </span>
          </div>

          <div className="mt-3 grid items-center gap-4 sm:grid-cols-[190px_1fr]">
            <div className="relative mx-auto h-[180px] w-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donut}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {donut.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="num font-display text-[22px] font-bold leading-none text-ink">
                  {numberId(data.status.total)}
                </span>
                <span className="mt-1 text-[9px] uppercase tracking-[0.1em] text-muted">
                  Pelanggan
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {donut.map((entry) => (
                <div key={entry.name} className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: entry.color }}
                  />
                  <span className="text-[11px] text-[#4F5A51]">{entry.name}</span>
                  <span className="num ml-auto text-[11px] font-semibold text-ink">
                    {numberId(entry.value)}
                  </span>
                  <span className="num w-11 text-right text-[10px] text-muted">
                    {percent(entry.value / total)}
                  </span>
                </div>
              ))}
              <div className="mt-3 border-t border-line pt-3">
                <p className="text-[10px] leading-relaxed text-muted">
                  Pelanggan dianggap churn setelah {data.thresholdMultiplier}× interval order
                  rata-rata mereka.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card flex flex-col p-5">
          <div>
            <h2 className="font-display text-[14px] font-bold text-ink">Tingkat risiko</h2>
            <p className="mt-0.5 text-[10.5px] text-muted">
              Porsi pelanggan yang butuh perhatian
            </p>
          </div>

          <div className="flex flex-1 items-center justify-center py-2">
            <div className="relative h-[160px] w-[160px]">
              <svg viewBox="0 0 140 140" className="h-full w-full" aria-hidden="true">
                <circle cx="70" cy="70" r={radius} fill="none" stroke="#E9E5D9" strokeWidth="12" />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={riskColor}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${circumference}`}
                  transform="rotate(-90 70 70)"
                />
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="num font-display text-[26px] font-bold leading-none" style={{ color: riskColor }}>
                  {percent(data.rates.risk)}
                </span>
                <span className="mt-1 text-[9px] uppercase tracking-[0.1em] text-muted">
                  Berisiko
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-[#F8E9DA] px-3 py-2.5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#A65A1F]">
                Berisiko
              </p>
              <p className="num mt-1 text-[15px] font-bold text-[#A65A1F]">
                {numberId(data.status.atRisk)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F7E3E1] px-3 py-2.5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#B42318]">
                Churn
              </p>
              <p className="num mt-1 text-[15px] font-bold text-[#B42318]">
                {numberId(data.status.churn)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {data.topAtRisk.length === 0 && data.topChurn.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            title="Belum ada pelanggan berisiko"
            description="Setelah data transaksi diunggah, pelanggan dengan risiko churn akan muncul di sini."
          />
        </div>
      ) : (
        <div className="mt-3 grid gap-3 xl:grid-cols-2">
          {data.topAtRisk.length > 0 ? (
            <RiskTable title="Berisiko tinggi" rows={data.topAtRisk} />
          ) : null}
          {data.topChurn.length > 0 ? (
            <RiskTable title="Sudah churn" rows={data.topChurn} />
          ) : null}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white/70 px-4 py-3 text-[10.5px] text-muted">
        <span className="font-semibold text-ink">Tips:</span>
        Prioritaskan pelanggan berisiko dengan belanja tinggi, lalu gunakan template win-back
        dari halaman Rekomendasi.
        <Link to="/recommendations" className="font-semibold text-royal">
          Buka rekomendasi →
        </Link>
      </div>
    </>
  );
}
