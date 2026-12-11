import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SegmentBadge } from "../components/Badges";
import {
  Avatar,
  ErrorNote,
  KpiCard,
  PageHeader,
  Spinner,
} from "../components/Ui";
import { api } from "../lib/api";
import { compactRupiah, numberId, percent } from "../lib/format";
import type { ClvResponse } from "../types";

const BUCKET_COLORS = ["#C8DDB3", "#8FB56A", "#2F5D45", "#7A9A5A", "#3C7A54", "#4E6B57"];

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

  const max = Math.max(...data.buckets.map((bucket) => bucket.count), 1);
  const totalBuckets = data.buckets.reduce((sum, bucket) => sum + bucket.count, 0) || 1;

  return (
    <>
      <PageHeader
        title="Nilai pelanggan"
        description="Estimasi nilai jangka panjang pelanggan dan sebaran belanjanya."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Rata-rata CLV" value={compactRupiah(data.average)} hint="Estimasi per pelanggan" />
        <KpiCard label="Median" value={compactRupiah(data.median)} tone="info" hint="Nilai tengah distribusi" />
        <KpiCard
          label="Tertinggi"
          value={compactRupiah(data.top[0]?.clvEstimate ?? 0)}
          tone="success"
          hint={data.top[0]?.name ?? "Belum ada data"}
        />
        <KpiCard
          label="Pelanggan dihitung"
          value={numberId(data.total)}
          hint="Basis estimasi CLV"
        />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1.35fr_1fr]">
        <div className="card p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-[14px] font-bold text-ink">Distribusi CLV</h2>
              <p className="mt-0.5 text-[10.5px] text-muted">
                Jumlah pelanggan per rentang estimasi
              </p>
            </div>
            <span className="rounded-full bg-soft px-2.5 py-1 text-[10px] font-semibold text-muted">
              {numberId(totalBuckets)} pelanggan
            </span>
          </div>

          <div className="mt-5 space-y-3.5">
            {data.buckets.map((bucket, index) => {
              const width = Math.max((bucket.count / max) * 100, bucket.count > 0 ? 4 : 0);
              return (
                <div key={bucket.label}>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-[#4F5A51]">{bucket.label}</span>
                    <span className="num text-[10.5px] font-semibold text-ink">
                      {numberId(bucket.count)}
                      <span className="ml-1.5 font-normal text-muted">
                        ({percent(bucket.count / totalBuckets, 0)})
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-soft">
                    <div
                      className="h-2.5 rounded-full transition-all duration-500"
                      style={{
                        width: `${width}%`,
                        background: BUCKET_COLORS[index % BUCKET_COLORS.length],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="font-display text-[14px] font-bold text-ink">CLV tertinggi</h2>
            <Link to="/customers" className="text-[10.5px] font-semibold text-royal">
              Semua
            </Link>
          </div>
          <div className="divide-y divide-[#E7E3D7]">
            {data.top.slice(0, 6).map((row, index) => (
              <Link
                key={row.id}
                to={`/customers/${row.id}`}
                className="group flex items-center gap-3 px-5 py-3 transition hover:bg-[#F4F1E8]"
              >
                <span className="num w-4 text-[10px] font-semibold text-muted">
                  {index + 1}
                </span>
                <Avatar name={row.name ?? row.externalId} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11.5px] font-semibold text-ink transition group-hover:text-royal">
                    {row.name ?? row.externalId}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <SegmentBadge segment={row.segment} />
                    <span className="text-[9.5px] text-muted">
                      {numberId(row.ordersCount)} order
                    </span>
                  </div>
                </div>
                <span className="num text-[11.5px] font-bold text-ink">
                  {compactRupiah(row.clvEstimate)}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="card mt-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[14px] font-bold text-ink">Asumsi perhitungan</h2>
            <p className="mt-0.5 text-[10.5px] text-muted">
              Dipakai untuk mengestimasi CLV seluruh pelanggan
            </p>
          </div>
          <Link
            to="/settings"
            className="rounded-lg border border-line px-2.5 py-1.5 text-[10.5px] font-semibold text-royal transition hover:bg-royalSoft"
          >
            Ubah di Pengaturan
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            ["Margin keuntungan", percent(data.assumptions.margin), "Porsi laba dari belanja"],
            [
              "Lifespan pelanggan",
              `${numberId(data.assumptions.lifespanMonths)} bulan`,
              "Perkiraan masa aktif",
            ],
            [
              "Minimum observasi",
              `${numberId(data.assumptions.minObservationMonths)} bulan`,
              "Batas data historis minimum",
            ],
          ].map(([label, value, hint]) => (
            <div key={label} className="rounded-xl border border-line bg-[#F4F1E8] p-4">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                {label}
              </p>
              <p className="num mt-1.5 font-display text-[19px] font-bold text-ink">{value}</p>
              <p className="mt-1 text-[10px] text-muted">{hint}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
