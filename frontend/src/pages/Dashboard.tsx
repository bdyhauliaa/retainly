import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SegmentBadge } from "../components/Badges";
import { Avatar, EmptyState, ErrorNote, Skeleton } from "../components/Ui";
import { api } from "../lib/api";
import { compactRupiah, monthLabel, numberId, percent } from "../lib/format";
import type {
  DashboardSummary,
  RecommendationsResponse,
} from "../types";

const SEGMENTS = ["Champions", "Loyal", "Potential", "At Risk", "New", "Hibernating"];

const SEGMENT_COLORS: Record<string, string> = {
  Champions: "#6F9A4E",
  Loyal: "#2F5D45",
  Potential: "#7A9A5A",
  New: "#4E6B57",
  "At Risk": "#D9772F",
  Hibernating: "#B7BFAF",
};

function HeroRing({ value }: { value: number }) {
  const percentValue = Math.max(0, Math.min(100, value * 100));
  return (
    <div
      className="relative grid h-[96px] w-[96px] shrink-0 place-items-center rounded-full"
      style={{
        background: `conic-gradient(#111A15 0 ${percentValue}%, rgba(17,26,21,0.12) 0)`,
      }}
      aria-label={`Repeat rate ${percent(value)}`}
    >
      <div className="grid h-[76px] w-[76px] place-items-center rounded-full bg-cream text-center">
        <div>
          <p className="num font-display text-[16px] font-extrabold leading-none tracking-[-0.03em] text-ink">
            {percent(value)}
          </p>
          <p className="mt-1 text-[7.5px] font-semibold uppercase tracking-[0.12em] text-muted">
            repeat
          </p>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="card flex min-w-0 flex-col items-center justify-center px-4 py-3.5 text-center">
      <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-muted">
        {label}
      </p>
      <p className="num mt-1.5 font-display text-[22px] font-extrabold leading-none tracking-[-0.04em] text-ink sm:text-[24px]">
        {value}
      </p>
      <p className="mt-1.5 truncate text-[9.5px] text-muted">{hint}</p>
    </div>
  );
}

export function Dashboard() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [ruleCount, setRuleCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<DashboardSummary>("/dashboard/summary")
      .then(setData)
      .catch((err: Error) => setError(err.message));

    api
      .get<RecommendationsResponse>("/recommendations")
      .then((result) => setRuleCount(result.items.length))
      .catch(() => setRuleCount(null));
  }, []);

  if (error) return <ErrorNote message={error} />;

  if (!data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="card p-5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-3 h-7 w-28" />
              <Skeleton className="mt-3 h-3 w-20" />
            </div>
          ))}
        </div>
        <div className="card h-64 p-5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-6 h-44 w-full" />
        </div>
      </div>
    );
  }

  if (data.kpi.customers === 0) {
    return (
      <>
        <div className="mb-6 text-center">
          <h1 className="font-display text-[32px] font-extrabold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[48px] lg:text-[60px]">
            Retensi Pelanggan
          </h1>
        </div>
        <EmptyState
          title="Belum ada data"
          description="Unggah file transaksi untuk melihat ringkasan retensi toko."
          action={
            <Link to="/import" className="btn-lime mt-2">
              Impor CSV
            </Link>
          }
        />
      </>
    );
  }

  const revenueData = data.revenueByMonth.map((row) => ({
    label: monthLabel(row.month),
    revenue: row.revenue,
  }));
  const totalCustomers = data.kpi.customers;
  const segmentDonut = data.segmentDistribution.map((row) => ({
    name: row.segment,
    value: row.customers,
    color: SEGMENT_COLORS[row.segment] ?? "#8A9289",
  }));
  const churnDonut = [
    { name: "Aktif", value: data.churnStatus.active, color: "#3C7A54" },
    { name: "Berisiko", value: data.churnStatus.atRisk, color: "#D9772F" },
    { name: "Churn", value: data.churnStatus.churn, color: "#B42318" },
  ];
  const churnTotal =
    data.churnStatus.active + data.churnStatus.atRisk + data.churnStatus.churn || 1;
  const championsSegment = data.segmentDistribution.find(
    (row) => row.segment === "Champions"
  );
  const atRiskSegment = data.segmentDistribution.find(
    (row) => row.segment === "At Risk"
  );
  const newSegment = data.segmentDistribution.find(
    (row) => row.segment === "New"
  );
  const atRiskRevenueShare =
    data.kpi.revenue > 0
      ? (atRiskSegment?.revenue ?? 0) / data.kpi.revenue
      : 0;

  return (
    <>
      <div className="relative flex flex-col items-center justify-center pb-8 pt-4 text-center lg:pb-10 lg:pt-6">
        <h1 className="font-display text-[32px] font-extrabold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[48px] lg:text-[60px]">
          Retensi Pelanggan
        </h1>

        <div className="mt-4 flex items-center justify-center gap-3 lg:absolute lg:right-0 lg:top-1/2 lg:mt-0 lg:-translate-y-1/2 lg:justify-end">
          <div className="hidden text-right sm:block">
            <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
              Repeat rate
            </p>
            <p className="mt-1 text-[10.5px] text-muted">
              {numberId(Math.round(data.kpi.repeatRate * totalCustomers))} pelanggan
              kembali order
            </p>
          </div>
          <HeroRing value={data.kpi.repeatRate} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Stat
          label="Pelanggan"
          value={numberId(data.kpi.customers)}
          hint={`${data.kpi.avgOrders.toFixed(1)} order rata-rata`}
        />
        <Stat
          label="Pendapatan"
          value={compactRupiah(data.kpi.revenue)}
          hint="Total belanja pelanggan"
        />
        <Stat
          label="Repeat rate"
          value={percent(data.kpi.repeatRate)}
          hint={`${numberId(data.kpi.repeaters)} pelanggan repeat`}
        />
        <Stat
          label="Berisiko churn"
          value={numberId(data.kpi.atRisk)}
          hint={`${percent(data.kpi.atRisk / totalCustomers)} dari total`}
        />
        <Stat
          label="Churn"
          value={numberId(data.kpi.churn)}
          hint={`${percent(data.kpi.churn / totalCustomers)} sudah berhenti`}
        />
        <Stat
          label="Rata-rata CLV"
          value={compactRupiah(data.kpi.avgClv)}
          hint="Estimasi per pelanggan"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
        <Link
          to="/customers"
          className="w-full rounded-full bg-ink px-2 py-2 text-center text-[10px] font-semibold text-white"
        >
          Semua
        </Link>
        {SEGMENTS.map((segment) => (
          <Link
            key={segment}
            to={`/customers?segment=${encodeURIComponent(segment)}`}
            className="w-full rounded-full border border-line bg-white/55 px-2 py-2 text-center text-[10px] font-semibold text-[#4F5A51] transition hover:border-lineStrong hover:bg-white hover:text-ink"
          >
            {segment}
          </Link>
        ))}
        <Link
          to="/import"
          className="w-full rounded-full bg-lime px-2 py-2 text-center text-[10px] font-bold text-forestDeep transition hover:bg-[#b8dc79]"
        >
          + Impor CSV
        </Link>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Link
          to="/segments"
          title="Buka Segmentasi & CLV"
          className="group relative flex h-full flex-col items-center justify-center rounded-2xl border border-[#C9DFBE] bg-[#E7F0DF] px-4 py-4 text-center font-poppins transition hover:-translate-y-0.5 hover:shadow-lift"
        >
          <span aria-hidden="true" className="absolute right-3 top-3 text-[10px] text-[#2F6B47] opacity-0 transition group-hover:opacity-100">
            ↗
          </span>
          <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#2F6B47]">
            Insight segmen
          </p>
          <p className="mt-2 text-[11.5px] font-medium leading-relaxed text-ink">
            <b>Champions</b> mencakup{" "}
            <b>{percent((championsSegment?.customers ?? 0) / Math.max(1, totalCustomers))}</b>{" "}
            pelanggan tetapi menyumbang{" "}
            <b>
              {percent(
                data.kpi.revenue > 0
                  ? (championsSegment?.revenue ?? 0) / data.kpi.revenue
                  : 0
              )}
            </b>{" "}
            pendapatan.
          </p>
        </Link>

        <Link
          to="/customers?status=at-risk"
          title="Buka pelanggan berisiko"
          className="group relative flex h-full flex-col items-center justify-center rounded-2xl border border-[#EAD3BE] bg-[#F8E9DA] px-4 py-4 text-center font-poppins transition hover:-translate-y-0.5 hover:shadow-lift"
        >
          <span aria-hidden="true" className="absolute right-3 top-3 text-[10px] text-[#A65A1F] opacity-0 transition group-hover:opacity-100">
            ↗
          </span>
          <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#A65A1F]">
            Risiko pendapatan
          </p>
          <p className="mt-2 text-[11.5px] font-medium leading-relaxed text-ink">
            Segmen <b>At Risk</b> membawa{" "}
            <b>{compactRupiah(atRiskSegment?.revenue ?? 0)}</b> (
            {percent(atRiskRevenueShare)}) pendapatan yang perlu dipertahankan.
          </p>
        </Link>

        <Link
          to="/customers?segment=New"
          title="Buka pelanggan baru"
          className="group relative flex h-full flex-col items-center justify-center rounded-2xl border border-[#CFE0F0] bg-[#EAF0E4] px-4 py-4 text-center font-poppins transition hover:-translate-y-0.5 hover:shadow-lift"
        >
          <span aria-hidden="true" className="absolute right-3 top-3 text-[10px] text-slateblue opacity-0 transition group-hover:opacity-100">
            ↗
          </span>
          <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slateblue">
            Pelanggan baru
          </p>
          <p className="mt-2 text-[11.5px] font-medium leading-relaxed text-ink">
            <b>{numberId(newSegment?.customers ?? 0)}</b> pelanggan baru (
            {percent((newSegment?.customers ?? 0) / Math.max(1, totalCustomers))} dari
            total) siap didorong ke order kedua.
          </p>
        </Link>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[1.6fr_1fr]">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#121D16] to-[#0C1410] p-4 text-[#F7F5EE] shadow-lift sm:p-5">
          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-lime/15 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-white/45">
                Tren pendapatan
              </p>
              <p className="num mt-1.5 font-display text-[26px] font-extrabold leading-none tracking-[-0.04em]">
                {compactRupiah(data.kpi.revenue)}
              </p>
            </div>
            <div className="flex gap-1.5">
              <Link
                to="/segments"
                aria-label="Lihat segmentasi dan CLV"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/20 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 19V9m5 10V5m5 14v-7m5 7V3" />
                </svg>
              </Link>
              <Link
                to="/recommendations"
                aria-label="Lihat rekomendasi"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/20 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l2.1 4.9L19 9l-4.9 2.1L12 16l-2.1-4.9L5 9l4.9-1.1L12 3Z" />
                </svg>
              </Link>
            </div>
          </div>

          <div className="relative mt-3 h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData} margin={{ left: 0, right: 4, top: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C9EA8D" stopOpacity={0.34} />
                    <stop offset="100%" stopColor="#C9EA8D" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(247,245,238,0.09)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 9, fill: "rgba(247,245,238,0.5)" }}
                  axisLine={false}
                  tickLine={false}
                  dy={6}
                />
                <YAxis
                  tick={{ fontSize: 9, fill: "rgba(247,245,238,0.5)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => `Rp${Math.round(Number(value) / 1_000_000)}jt`}
                  width={38}
                />
                <Tooltip
                  formatter={(value) => [compactRupiah(Number(value)), "Pendapatan"]}
                  contentStyle={{
                    fontSize: 11,
                    borderRadius: 10,
                    border: "1px solid rgba(247,245,238,0.14)",
                    background: "#14211A",
                    color: "#F7F5EE",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#C9EA8D"
                  strokeWidth={2.4}
                  fill="url(#revenueFill)"
                  activeDot={{ r: 4, strokeWidth: 2, stroke: "#0C1410", fill: "#C9EA8D" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="relative mt-3 flex flex-wrap items-center gap-3 border-t border-white/10 pt-3">
            <div className="flex">
              {data.topAtRisk.slice(0, 4).map((row, index) => (
                <span
                  key={row.id}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0C1410] text-[8px] font-bold text-[#1B291D] ${
                    index > 0 ? "-ml-2" : ""
                  }`}
                  style={{
                    background: ["#E9B872", "#C9EA8D", "#D8A6A0", "#A9C7D8"][index % 4],
                  }}
                  title={row.name ?? row.externalId}
                >
                  {(row.name ?? row.externalId).slice(0, 2).toUpperCase()}
                </span>
              ))}
            </div>
            <p className="text-[10px] leading-snug text-white/55">
              <span className="font-semibold text-white">
                {numberId(data.kpi.atRisk)} pelanggan prioritas
              </span>
              <br />
              belanja tinggi &amp; berisiko
            </p>
            <Link
              to="/customers?status=at-risk"
              className="ml-auto rounded-full bg-lime px-3 py-1.5 text-[10px] font-bold text-forestDeep transition hover:bg-[#b8dc79]"
            >
              Lihat →
            </Link>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <div className="card flex flex-col p-4">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#F8E9DA] text-[#A65A1F]">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.3 3.9 2.4 17.4A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z" />
                </svg>
              </span>
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
                Pelanggan berisiko
              </p>
            </div>
            <p className="num mt-3 font-display text-[30px] font-extrabold leading-none tracking-[-0.05em] text-ink">
              {numberId(data.kpi.atRisk)}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-[#F8E9DA] px-2 py-0.5 text-[9.5px] font-bold text-[#A65A1F]">
                {percent(data.kpi.atRisk / totalCustomers)} dari total
              </span>
              <span className="rounded-full bg-soft px-2 py-0.5 text-[9.5px] font-semibold text-muted">
                {numberId(data.kpi.churn)} churn
              </span>
            </div>
            <div className="mt-auto flex items-center justify-between pt-3">
              <span className="text-[9.5px] text-muted">Butuh win-back</span>
              <Link
                to="/churn"
                aria-label="Buka halaman churn"
                className="grid h-8 w-8 place-items-center rounded-full bg-ink text-white transition hover:bg-forest"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17 17 7M9 7h8v8" />
                </svg>
              </Link>
            </div>
          </div>

          <div className="flex flex-col rounded-2xl border border-[#B9D98A] bg-gradient-to-br from-[#D5EE9D] to-[#C4E483] p-4">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-forestDeep/10 text-forestDeep">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l2.1 4.9L19 9l-4.9 2.1L12 16l-2.1-4.9L5 9l4.9-1.1L12 3Z" />
                </svg>
              </span>
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#3E5136]">
                Rekomendasi siap kirim
              </p>
            </div>
            <p className="num mt-3 font-display text-[30px] font-extrabold leading-none tracking-[-0.05em] text-forestDeep">
              {ruleCount ?? "—"}
            </p>
            <p className="mt-2 text-[10px] leading-relaxed text-[#40563A]">
              Aturan pesan untuk tiap segmen dan status churn.
            </p>
            <div className="mt-auto flex items-center justify-between pt-3">
              <Link to="/recommendations" className="text-[10px] font-bold text-forestDeep">
                Buka rekomendasi
              </Link>
              <Link
                to="/recommendations"
                aria-label="Buka rekomendasi"
                className="grid h-8 w-8 place-items-center rounded-full bg-forestDeep text-lime transition hover:bg-forest"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 5 5L20 7" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-[14px] font-bold text-ink">Komposisi segmen</h2>
              <p className="mt-0.5 text-[10px] text-muted">
                Distribusi pelanggan per segmen
              </p>
            </div>
            <span className="rounded-full bg-soft px-2.5 py-1 text-[10px] font-semibold text-muted">
              {numberId(totalCustomers)} pelanggan
            </span>
          </div>

          <div className="mt-2 grid items-center gap-3 sm:grid-cols-[170px_1fr]">
            <div className="relative mx-auto h-[170px] w-[170px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={segmentDonut}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={51}
                    outerRadius={76}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {segmentDonut.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [
                      `${numberId(Number(value))} pelanggan`,
                      String(name),
                    ]}
                    contentStyle={{ fontSize: 11, borderRadius: 10, border: "1px solid #DCD7CA" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="num font-display text-[22px] font-extrabold leading-none text-ink">
                  {numberId(totalCustomers)}
                </span>
                <span className="mt-1 text-[8.5px] uppercase tracking-[0.1em] text-muted">
                  pelanggan
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {segmentDonut.map((entry) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
                  <span className="text-[10.5px] text-[#4F5A51]">{entry.name}</span>
                  <span className="num ml-auto text-[10.5px] font-semibold text-ink">
                    {numberId(entry.value)}
                  </span>
                  <span className="num w-10 text-right text-[9.5px] text-muted">
                    {percent(totalCustomers > 0 ? entry.value / totalCustomers : 0)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-[14px] font-bold text-ink">Status churn</h2>
              <p className="mt-0.5 text-[10px] text-muted">
                Sebaran status pelanggan saat ini
              </p>
            </div>
            <span className="rounded-full bg-[#F8E9DA] px-2.5 py-1 text-[10px] font-semibold text-[#A65A1F]">
              {percent(data.kpi.churn / Math.max(1, totalCustomers))} churn
            </span>
          </div>

          <div className="mt-2 grid items-center gap-3 sm:grid-cols-[170px_1fr]">
            <div className="relative mx-auto h-[170px] w-[170px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={churnDonut}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={51}
                    outerRadius={76}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {churnDonut.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [
                      `${numberId(Number(value))} pelanggan`,
                      String(name),
                    ]}
                    contentStyle={{ fontSize: 11, borderRadius: 10, border: "1px solid #DCD7CA" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="num font-display text-[22px] font-extrabold leading-none text-ink">
                  {numberId(churnTotal)}
                </span>
                <span className="mt-1 text-[8.5px] uppercase tracking-[0.1em] text-muted">
                  pelanggan
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {churnDonut.map((entry) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
                  <span className="text-[10.5px] text-[#4F5A51]">{entry.name}</span>
                  <span className="num ml-auto text-[10.5px] font-semibold text-ink">
                    {numberId(entry.value)}
                  </span>
                  <span className="num w-10 text-right text-[9.5px] text-muted">
                    {percent(entry.value / churnTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card mt-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
          <div>
            <h2 className="font-display text-[14px] font-bold text-ink">Prioritas win-back</h2>
            <p className="mt-0.5 text-[10px] text-muted">
              Pelanggan berstatus berisiko dengan belanja tertinggi
            </p>
          </div>
          <Link
            to="/customers?status=at-risk"
            className="rounded-lg border border-line bg-white/60 px-2.5 py-1.5 text-[10px] font-semibold text-forest transition hover:bg-white"
          >
            Lihat semua
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="border-y border-line bg-[#F4F1E8]">
              <tr>
                <th className="th">Pelanggan</th>
                <th className="th">Segmen</th>
                <th className="th text-right">Hari</th>
                <th className="th text-right">Belanja</th>
                <th className="th text-right">Estimasi CLV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E3D7]">
              {data.topAtRisk.map((row) => (
                <tr key={row.id} className="group transition hover:bg-[#F4F1E8]">
                  <td className="td">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={row.name ?? row.externalId} />
                      <div className="min-w-0">
                        <Link
                          to={`/customers/${row.id}`}
                          className="block truncate font-semibold text-ink transition group-hover:text-forest"
                        >
                          {row.name ?? row.externalId}
                        </Link>
                        <p className="text-[10px] text-[#8A9289]">{row.externalId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="td">
                    <SegmentBadge segment={row.segment} />
                  </td>
                  <td className="td text-right">
                    <span className="inline-flex rounded-full bg-[#F8E9DA] px-2 py-0.5 text-[10px] font-semibold text-[#A65A1F]">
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
    </>
  );
}
