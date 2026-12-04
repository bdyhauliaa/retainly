import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChurnBadge, SegmentBadge } from "../components/Badges";
import { Avatar, ErrorNote, PageHeader, TableSkeleton } from "../components/Ui";
import { api } from "../lib/api";
import { compactRupiah, numberId, shortDate } from "../lib/format";
import type { CustomerList } from "../types";

const SEGMENTS = ["Champions", "Loyal", "Potential", "New", "At Risk", "Hibernating"];

export function Customers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [segment, setSegment] = useState(searchParams.get("segment") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "spend");
  const [page, setPage] = useState(Number(searchParams.get("page") ?? 1));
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
  const firstRow = data && data.total > 0 ? (data.page - 1) * data.pageSize + 1 : 0;
  const lastRow = data ? Math.min(data.page * data.pageSize, data.total) : 0;

  return (
    <>
      <PageHeader
        title="Pelanggan"
        description="Cari, filter, dan buka profil pelanggan untuk melihat riwayat dan rekomendasinya."
        action={
          <Link to="/import" className="btn-secondary">
            Impor CSV
          </Link>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <div className="card px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:max-w-[280px]">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z" />
            </svg>
            <input
              className="input pl-9"
              placeholder="Cari nama atau ID"
              aria-label="Cari nama atau ID pelanggan"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <select
            className="input max-w-[150px]"
            value={segment}
            onChange={(event) => setSegment(event.target.value)}
            aria-label="Filter segmen"
          >
            <option value="">Semua segmen</option>
            {SEGMENTS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            className="input max-w-[140px]"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter status"
          >
            <option value="">Semua status</option>
            <option value="active">Aktif</option>
            <option value="at-risk">Berisiko</option>
            <option value="churn">Churn</option>
          </select>
          <select
            className="input max-w-[165px]"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            aria-label="Urutkan"
          >
            <option value="spend">Belanja tertinggi</option>
            <option value="recent">Order terbaru</option>
            <option value="churn">Lama tidak order</option>
            <option value="name">Nama</option>
          </select>
          <span className="ml-auto rounded-full bg-soft px-2.5 py-1 text-[10.5px] font-semibold text-muted">
            {data ? `${numberId(data.total)} pelanggan` : "…"}
          </span>
        </div>
      </div>

      <div className="card mt-3 overflow-hidden">
        {loading && !data ? (
          <TableSkeleton rows={8} columns={6} />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="border-b border-line bg-[#F4F1E8]">
                <tr>
                  <th className="th">Pelanggan</th>
                  <th className="th hidden md:table-cell">Order terakhir</th>
                  <th className="th hidden text-right sm:table-cell">Order</th>
                  <th className="th text-right">Belanja</th>
                  <th className="th">Segmen</th>
                  <th className="th">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E3D7]">
                {(data?.items ?? []).map((customer) => (
                  <tr key={customer.id} className="group transition hover:bg-[#F4F1E8]">
                    <td className="td">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={customer.name ?? customer.externalId} />
                        <div className="min-w-0">
                          <Link
                            to={`/customers/${customer.id}`}
                            className="block truncate font-semibold text-ink transition group-hover:text-royal"
                          >
                            {customer.name ?? customer.externalId}
                          </Link>
                          <p className="text-[10px] text-[#8A9289]">{customer.externalId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="td hidden md:table-cell">{shortDate(customer.lastOrderAt)}</td>
                    <td className="td num hidden text-right sm:table-cell">
                      {numberId(customer.ordersCount)}
                    </td>
                    <td className="td num text-right font-medium">
                      {compactRupiah(customer.totalSpend)}
                    </td>
                    <td className="td">
                      <SegmentBadge segment={customer.segment} />
                    </td>
                    <td className="td">
                      <ChurnBadge status={customer.churnStatus} />
                    </td>
                  </tr>
                ))}
                {data && data.items.length === 0 ? (
                  <tr>
                    <td className="td py-12 text-center text-muted" colSpan={6}>
                      Tidak ada pelanggan yang cocok dengan filter ini.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[10.5px] text-muted">
          {data && data.total > 0
            ? `Menampilkan ${numberId(firstRow)}–${numberId(lastRow)} dari ${numberId(data.total)}`
            : "Tidak ada data"}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Sebelumnya
          </button>
          <span className="rounded-lg border border-line bg-white px-3 py-2 text-[11px] font-semibold text-ink">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            className="btn-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Berikutnya
          </button>
        </div>
      </div>
    </>
  );
}
