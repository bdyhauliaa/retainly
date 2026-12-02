import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChurnBadge, SegmentBadge } from "../components/Badges";
import { ErrorNote, PageHeader, Spinner } from "../components/Ui";
import { api } from "../lib/api";
import { numberId, rupiah, shortDate } from "../lib/format";
import type { CustomerList } from "../types";

const SEGMENTS = ["Champions", "Loyal", "Potential", "At Risk", "Hibernating"];

export function Customers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [segment, setSegment] = useState(searchParams.get("segment") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "spend");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CustomerList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, segment, status, sort]);

  useEffect(() => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (segment) params.set("segment", segment);
    if (status) params.set("status", status);
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("pageSize", "20");

    setSearchParams(params, { replace: true });

    api
      .get<CustomerList>(`/customers?${params.toString()}`)
      .then(setData)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [debouncedQuery, segment, status, sort, page, setSearchParams]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <PageHeader
        title="Pelanggan"
        description="Cari pelanggan, lihat segmennya, dan buka detail untuk melihat riwayat transaksi."
      />

      {error ? <ErrorNote message={error} /> : null}

      <div className="card p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <label className="label" htmlFor="search">
              Cari nama atau ID
            </label>
            <input
              id="search"
              className="input"
              placeholder="Contoh: Ayu atau CUST-00012"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor="segment">
              Segmen
            </label>
            <select
              id="segment"
              className="input"
              value={segment}
              onChange={(event) => setSegment(event.target.value)}
            >
              <option value="">Semua segmen</option>
              {SEGMENTS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="status">
              Status churn
            </label>
            <select
              id="status"
              className="input"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">Semua status</option>
              <option value="active">Aktif</option>
              <option value="at-risk">Berisiko</option>
              <option value="churn">Churn</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Urutkan:</span>
            <select
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="spend">Total belanja</option>
              <option value="recent">Order terakhir</option>
              <option value="churn">Lama tidak order</option>
              <option value="name">Nama</option>
            </select>
          </div>
          <p className="text-xs text-slate-500">
            {data ? `${numberId(data.total)} pelanggan ditemukan` : "Memuat…"}
          </p>
        </div>
      </div>

      <div className="card mt-4 overflow-hidden">
        {loading && !data ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="th">Pelanggan</th>
                  <th className="th">Segmen</th>
                  <th className="th">Status</th>
                  <th className="th">Order</th>
                  <th className="th">Total belanja</th>
                  <th className="th">Order terakhir</th>
                  <th className="th">Estimasi CLV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.items ?? []).map((customer) => (
                  <tr key={customer.id} className="hover:bg-slate-50">
                    <td className="td">
                      <Link
                        to={`/customers/${customer.id}`}
                        className="font-medium text-slate-900 hover:text-brand-600"
                      >
                        {customer.name ?? customer.externalId}
                      </Link>
                      <p className="text-xs text-slate-400">{customer.externalId}</p>
                    </td>
                    <td className="td">
                      <SegmentBadge segment={customer.segment} />
                    </td>
                    <td className="td">
                      <ChurnBadge status={customer.churnStatus} />
                    </td>
                    <td className="td">{numberId(customer.ordersCount)}</td>
                    <td className="td">{rupiah(customer.totalSpend)}</td>
                    <td className="td">
                      {shortDate(customer.lastOrderAt)}
                      <p className="text-xs text-slate-400">
                        {numberId(customer.daysSinceLast)} hari lalu
                      </p>
                    </td>
                    <td className="td">{rupiah(customer.clvEstimate)}</td>
                  </tr>
                ))}

                {data && data.items.length === 0 ? (
                  <tr>
                    <td className="td py-10 text-center text-slate-500" colSpan={7}>
                      Tidak ada pelanggan yang cocok dengan filter ini.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <button
          type="button"
          className="btn-secondary"
          disabled={page <= 1}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
        >
          Sebelumnya
        </button>
        <p className="text-xs text-slate-500">
          Halaman {page} dari {totalPages}
        </p>
        <button
          type="button"
          className="btn-secondary"
          disabled={page >= totalPages}
          onClick={() => setPage((current) => current + 1)}
        >
          Berikutnya
        </button>
      </div>
    </>
  );
}
