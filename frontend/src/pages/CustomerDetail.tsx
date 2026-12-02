import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChurnBadge, SegmentBadge } from "../components/Badges";
import { ErrorNote, KpiCard, PageHeader, Spinner } from "../components/Ui";
import { api } from "../lib/api";
import { numberId, rupiah, shortDate } from "../lib/format";
import type { CustomerDetail as CustomerDetailType } from "../types";

const RfmBar = ({ label, value }: { label: string; value: number }) => (
  <div>
    <div className="flex items-center justify-between text-xs text-slate-500">
      <span>{label}</span>
      <span className="font-semibold text-slate-700">{value}/5</span>
    </div>
    <div className="mt-1 h-2 rounded-full bg-slate-100">
      <div
        className="h-2 rounded-full bg-brand-500"
        style={{ width: `${(Math.max(1, value) / 5) * 100}%` }}
      />
    </div>
  </div>
);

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
        title={data.name ?? data.externalId}
        description={`ID pelanggan ${data.externalId} · ${data.phone ?? "nomor belum tersedia"}`}
        action={
          <Link to="/customers" className="btn-secondary">
            Kembali
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <SegmentBadge segment={data.segment} />
        <ChurnBadge status={data.churnStatus} />
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
          RFM {data.rfmScore}
        </span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total belanja" value={rupiah(data.totalSpend)} />
        <KpiCard label="Jumlah order" value={numberId(data.ordersCount)} />
        <KpiCard label="Rata-rata order" value={rupiah(data.avgOrderValue)} />
        <KpiCard
          label="Estimasi CLV"
          value={rupiah(data.clvEstimate)}
          hint="Estimasi, bukan nilai pasti"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900">Skor RFM</h2>
          <p className="text-xs text-slate-500">
            Recency, Frequency, Monetary — masing-masing 1 sampai 5.
          </p>
          <div className="mt-4 space-y-3">
            <RfmBar label="Recency (terakhir beli)" value={data.rfmR} />
            <RfmBar label="Frequency (frekuensi order)" value={data.rfmF} />
            <RfmBar label="Monetary (nilai belanja)" value={data.rfmM} />
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">
                Order pertama
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {shortDate(data.firstOrderAt)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">
                Order terakhir
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {shortDate(data.lastOrderAt)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">
                Sejak order terakhir
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {numberId(data.daysSinceLast)} hari
              </p>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900">Yang harus dilakukan</h2>
          <p className="mt-2 text-sm text-slate-600">
            {data.churnStatus === "churn"
              ? "Pelanggan ini sudah lama tidak kembali. Kirim satu pesan reaktivasi terakhir, lalu keluarkan dari daftar kampanye jika tidak direspons."
              : data.churnStatus === "at-risk"
                ? "Kirim win-back personal dengan tenggat 7 hari. Prioritaskan karena nilai belanjanya masih tinggi."
                : data.segment === "Champions"
                  ? "Pertahankan dengan apresiasi dan akses awal produk baru. Minta ulasan sebagai bukti sosial."
                  : "Dorong pembelian berikutnya dengan pengingat ramah dan insentif ongkir."}
          </p>
          <Link to="/recommendations" className="btn-secondary mt-4 w-full">
            Lihat template pesan
          </Link>
        </div>
      </div>

      <div className="card mt-4 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Riwayat transaksi</h2>
          <p className="text-xs text-slate-500">50 transaksi terakhir</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Order ID</th>
                <th className="th">Tanggal</th>
                <th className="th">Kanal</th>
                <th className="th">Status</th>
                <th className="th">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.orders.map((order) => (
                <tr key={order.orderId}>
                  <td className="td font-mono text-xs">{order.orderId}</td>
                  <td className="td">{shortDate(order.orderDate)}</td>
                  <td className="td">{order.channel ?? "—"}</td>
                  <td className="td">{order.status}</td>
                  <td className="td">{rupiah(order.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
