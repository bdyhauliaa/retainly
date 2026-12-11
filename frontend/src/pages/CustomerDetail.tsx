import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChurnBadge, SegmentBadge } from "../components/Badges";
import {
  Avatar,
  ErrorNote,
  KpiCard,
  PageHeader,
  Spinner,
} from "../components/Ui";
import { api } from "../lib/api";
import { compactRupiah, numberId, shortDate } from "../lib/format";
import type { CustomerDetail as CustomerDetailType } from "../types";

const ORDER_STATUS_LABEL: Record<string, string> = {
  completed: "Selesai",
  complete: "Selesai",
  paid: "Dibayar",
  pending: "Menunggu",
  processing: "Diproses",
};

const ORDER_STATUS_STYLE = (status: string): string => {
  if (status === "completed" || status === "complete" || status === "paid") {
    return "bg-[#E7F0DF] text-[#2F6B47]";
  }
  if (status === "pending" || status === "processing") {
    return "bg-[#F8E9DA] text-[#A65A1F]";
  }
  return "bg-[#E7E6DE] text-[#58645A]";
};

const RfmBar = ({ label, value }: { label: string; value: number }) => (
  <div className="flex items-center gap-3">
    <span className="w-20 text-[10.5px] text-[#4F5A51]">{label}</span>
    <span className="h-2 flex-1 overflow-hidden rounded-full bg-soft">
      <span
        className="block h-2 rounded-full bg-gradient-to-r from-[#A9C88A] to-royal"
        style={{ width: `${Math.max(1, value) * 20}%` }}
      />
    </span>
    <span className="num w-4 text-right text-[11px] font-bold text-ink">{value}</span>
  </div>
);

const dateParts = (iso: string) => {
  const date = new Date(`${iso.slice(0, 10)}T00:00:00`);
  return {
    day: date.toLocaleDateString("id-ID", { day: "2-digit" }),
    month: date.toLocaleDateString("id-ID", { month: "short" }),
    year: date.toLocaleDateString("id-ID", { year: "numeric" }),
  };
};

export function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<CustomerDetailType | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api
      .get<CustomerDetailType>(`/customers/${id}`)
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, [id]);

  if (error) return <ErrorNote message={error} />;
  if (!data) return <Spinner />;

  return (
    <>
      <PageHeader
        title="Detail pelanggan"
        description="Profil, riwayat transaksi, dan sinyal retensi pelanggan ini."
        action={
          <Link to="/customers" className="btn-secondary">
            Kembali
          </Link>
        }
      />

      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <Avatar name={data.name ?? data.externalId} size="lg" />
          <div>
            <h2 className="font-display text-[20px] font-bold leading-tight text-ink">
              {data.name ?? data.externalId}
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">
              {data.externalId} · {data.phone ?? "nomor belum ada"}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <SegmentBadge segment={data.segment} />
              <ChurnBadge status={data.churnStatus} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-line bg-[#F4F1E8] px-4 py-3">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">
              Skor RFM
            </p>
            <p className="num mt-1 font-display text-[24px] font-extrabold leading-none text-royal">
              {data.rfmScore}
            </p>
          </div>
          <div className="h-10 w-px bg-line" />
          <div className="space-y-1 text-[10.5px] text-muted">
            <p>Terakhir order · {shortDate(data.lastOrderAt)}</p>
            <p>{numberId(data.daysSinceLast)} hari sejak order terakhir</p>
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Belanja" value={compactRupiah(data.totalSpend)} hint="Total belanja" />
        <KpiCard
          label="Order"
          value={`${numberId(data.ordersCount)}×`}
          hint={`Rata-rata ${compactRupiah(data.avgOrderValue)}`}
          tone="info"
        />
        <KpiCard
          label="Terakhir"
          value={shortDate(data.lastOrderAt)}
          hint={`${numberId(data.daysSinceLast)} hari lalu`}
        />
        <KpiCard
          label="Estimasi CLV"
          value={compactRupiah(data.clvEstimate)}
          hint="Nilai jangka panjang"
          tone="success"
        />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1.45fr_1fr]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <h2 className="font-display text-[14px] font-bold text-ink">Riwayat pembelian</h2>
              <p className="mt-0.5 text-[10.5px] text-muted">Maksimal 50 order terakhir</p>
            </div>
            <span className="rounded-full bg-soft px-2.5 py-1 text-[10px] font-semibold text-muted">
              {numberId(data.orders.length)} order
            </span>
          </div>

          <div className="max-h-[430px] overflow-y-auto">
            {data.orders.length === 0 ? (
              <p className="px-5 py-10 text-center text-[11px] text-muted">
                Belum ada riwayat order.
              </p>
            ) : (
              <div className="divide-y divide-[#E7E3D7]">
                {data.orders.map((order, index) => {
                  const date = dateParts(order.orderDate);
                  return (
                    <div key={order.orderId} className="flex items-start gap-3 px-5 py-3">
                      <div className="w-10 shrink-0 text-right">
                        <p className="num text-[12px] font-bold leading-none text-ink">
                          {date.day}
                        </p>
                        <p className="mt-0.5 text-[9px] uppercase text-muted">{date.month}</p>
                      </div>
                      <div className="relative flex h-full flex-col items-center pt-1">
                        <span className="h-2 w-2 rounded-full border-2 border-royal bg-white" />
                        {index < data.orders.length - 1 ? (
                          <span className="mt-1 w-px flex-1 bg-line" />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-mono text-[10.5px] font-medium text-ink">
                            {order.orderId}
                          </p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${ORDER_STATUS_STYLE(order.status)}`}
                          >
                            {ORDER_STATUS_LABEL[order.status] ?? order.status}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-muted">
                          {order.channel ?? "Kanal tidak diketahui"} · {date.year}
                        </p>
                      </div>
                      <span className="num shrink-0 text-[11.5px] font-semibold text-ink">
                        {compactRupiah(order.total)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[14px] font-bold text-ink">Skor RFM</h2>
              <span className="rounded-full bg-royalSoft px-2.5 py-1 text-[10px] font-semibold text-royal">
                {data.segment}
              </span>
            </div>
            <div className="mt-4 space-y-3.5">
              <RfmBar label="Recency" value={data.rfmR} />
              <RfmBar label="Frequency" value={data.rfmF} />
              <RfmBar label="Monetary" value={data.rfmM} />
            </div>
            <p className="mt-4 border-t border-line pt-3 text-[10px] leading-relaxed text-muted">
              R = seberapa baru order terakhir, F = seberapa sering order, M = seberapa besar
              belanja. Skor 1–5, makin tinggi makin baik.
            </p>
          </div>

          <div className="card p-5">
            <h2 className="font-display text-[14px] font-bold text-ink">Ringkasan</h2>
            <div className="mt-3 space-y-2.5 text-[11px]">
              {[
                ["Order pertama", shortDate(data.firstOrderAt)],
                ["Order terakhir", shortDate(data.lastOrderAt)],
                ["Sejak terakhir", `${numberId(data.daysSinceLast)} hari`],
                ["Rata-rata order", compactRupiah(data.avgOrderValue)],
                ["Total belanja", compactRupiah(data.totalSpend)],
                ["CLV historis", compactRupiah(data.clvHistorical)],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3">
                  <span className="text-muted">{label}</span>
                  <span className="num font-semibold text-ink">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
