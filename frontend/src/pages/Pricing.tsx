import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ErrorNote, Spinner, Toast } from "../components/Ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { numberId, rupiah, shortDate } from "../lib/format";
import type { BillingResponse, PlanDefinition, PlanId } from "../types";

const CheckIcon = ({ className = "h-3 w-3" }: { className?: string }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2.4}
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
  </svg>
);

const ComparisonMark = ({ ok }: { ok: boolean | "roadmap" }) => {
  if (ok === "roadmap") {
    return (
      <span className="inline-flex rounded-full bg-[#F8E9DA] px-2 py-0.5 text-[9px] font-semibold text-[#A65A1F]">
        Roadmap
      </span>
    );
  }
  if (!ok) {
    return (
      <span
        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F1EDE3] text-[10px] font-medium text-[#B4B9B0]"
        aria-label="Belum tersedia"
      >
        —
      </span>
    );
  }
  return (
    <span
      className="mx-auto inline-flex h-5 w-5 items-center justify-center rounded-full bg-limeSoft text-forest"
      aria-label="Tersedia"
    >
      <CheckIcon className="h-3 w-3" />
    </span>
  );
};

export function Pricing() {
  const { updateWorkspacePlan } = useAuth();
  const [billing, setBilling] = useState<BillingResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingPlanId, setPendingPlanId] = useState<PlanId | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get<BillingResponse>("/billing")
      .then((data) => setBilling(data))
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!pendingPlanId) return;
    const previousOverflow = document.body.style.overflow;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) setPendingPlanId(null);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [pendingPlanId, saving]);

  const currentPlan = useMemo(
    () =>
      billing?.plans.find((plan) => plan.id === billing.currentPlanId) ?? null,
    [billing]
  );

  const pendingPlan = useMemo(
    () => billing?.plans.find((plan) => plan.id === pendingPlanId) ?? null,
    [billing, pendingPlanId]
  );

  const confirmPlan = async () => {
    if (!billing || !pendingPlan || !billing.isOwner || saving) return;

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const updated = await api.patch<BillingResponse>("/billing/plan", {
        planId: pendingPlan.id,
      });
      setBilling(updated);
      updateWorkspacePlan(updated.currentPlanId);
      setPendingPlanId(null);
      setNotice(`Paket ${pendingPlan.name} diaktifkan (mode demo).`);
    } catch (err) {
      setPendingPlanId(null);
      setError(err instanceof Error ? err.message : "Gagal mengubah paket");
    } finally {
      setSaving(false);
    }
  };

  if (error && !billing) return <ErrorNote message={error} />;
  if (!billing || !currentPlan) return <Spinner />;

  const customerPercent = Math.min(
    100,
    Math.round((billing.usage.customers / currentPlan.maxCustomers) * 100)
  );
  const customersOver = billing.usage.customers > currentPlan.maxCustomers;
  const customerPercentLabel =
    billing.usage.customers > 0 && customerPercent === 0
      ? "<1%"
      : `${customerPercent}%`;
  const remainingCustomers = Math.max(
    0,
    currentPlan.maxCustomers - billing.usage.customers
  );
  const uploadsReached =
    currentPlan.maxUploadsPerMonth !== null &&
    billing.usage.uploadsThisMonth >= currentPlan.maxUploadsPerMonth;
  const uploadPercent =
    currentPlan.maxUploadsPerMonth === null
      ? 0
      : Math.min(
          100,
          Math.round(
            (billing.usage.uploadsThisMonth /
              currentPlan.maxUploadsPerMonth) *
              100
          )
        );

  const pendingCustomerOver =
    pendingPlan !== null &&
    billing.usage.customers > pendingPlan.maxCustomers;
  const pendingUploadReached =
    pendingPlan !== null &&
    pendingPlan.maxUploadsPerMonth !== null &&
    billing.usage.uploadsThisMonth >= pendingPlan.maxUploadsPerMonth;
  const isDowngrade =
    pendingPlan !== null &&
    billing.plans.findIndex((plan) => plan.id === pendingPlan.id) <
      billing.plans.findIndex((plan) => plan.id === billing.currentPlanId);

  const compareRows: {
    label: string;
    value: (plan: PlanDefinition) => string | boolean | "roadmap";
  }[] = [
    {
      label: "Harga per bulan",
      value: (plan) => rupiah(plan.price),
    },
    {
      label: "Batas pelanggan",
      value: (plan) => `Hingga ${numberId(plan.maxCustomers)}`,
    },
    {
      label: "Unggah CSV per bulan",
      value: (plan) =>
        plan.maxUploadsPerMonth === null
          ? "Tak dibatasi"
          : `${numberId(plan.maxUploadsPerMonth)}×`,
    },
    {
      label: "Analitik RFM & segmen",
      value: () => true,
    },
    {
      label: "Status churn",
      value: (plan) => plan.id !== "free",
    },
    {
      label: "Estimasi CLV",
      value: (plan) => plan.id === "growth" || plan.id === "pro",
    },
    {
      label: "Rekomendasi & ekspor kampanye",
      value: (plan) => plan.id === "growth" || plan.id === "pro",
    },
    {
      label: "Ekspor dasar",
      value: (plan) => plan.id !== "free",
    },
    {
      label: "Multi-toko & API",
      value: (plan) => (plan.id === "pro" ? "roadmap" : false),
    },
  ];

  return (
    <>
      <section className="relative mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-forest" />
            Model bisnis
          </span>
          <h1 className="mt-2.5 font-display text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink">
            Paket &amp; Harga
          </h1>
          <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted">
            Pilih paket sesuai jumlah pelanggan dan kebutuhan retensi toko.
            Paket aktif membatasi unggahan CSV dan jumlah pelanggan yang dapat
            diproses.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-[#D6E2CC] bg-limeSoft/80 px-3 py-1.5 text-[10px] font-semibold text-forest">
          <span className="h-1.5 w-1.5 rounded-full bg-forest" />
          Mode demo · pembayaran belum aktif
        </span>
      </section>

      {error ? (
        <div className="mb-4">
          <ErrorNote message={error} />
        </div>
      ) : null}

      <section className="relative overflow-hidden rounded-[24px] bg-forest p-5 text-white shadow-[0_24px_55px_-32px_rgba(17,26,21,0.9)] sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-lime/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-[#6E9678]/35 blur-3xl" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

        <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:gap-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-lime/15 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-lime">
                Paket aktif
              </span>
              <span className="rounded-full bg-white/[0.08] px-2.5 py-1 text-[9.5px] font-medium text-white/65">
                Aktif sejak {shortDate(billing.planStartedAt)}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-2">
              <h2 className="font-display text-[32px] font-bold leading-none tracking-[-0.03em] text-white">
                {currentPlan.name}
              </h2>
              <span className="num pb-0.5 text-[13px] font-semibold text-lime">
                {rupiah(currentPlan.price)}
                <span className="font-medium text-white/45"> / bulan</span>
              </span>
            </div>

            <p className="mt-2 max-w-md text-[11.5px] leading-relaxed text-white/60">
              {currentPlan.tagline}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-2.5 py-1.5 text-[10px] font-medium text-white/75">
                <svg
                  className="h-3 w-3 text-lime"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 19v-1a4 4 0 0 0-8 0v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
                </svg>
                Maks {numberId(currentPlan.maxCustomers)} pelanggan
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-2.5 py-1.5 text-[10px] font-medium text-white/75">
                <svg
                  className="h-3 w-3 text-lime"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                </svg>
                {currentPlan.maxUploadsPerMonth === null
                  ? "Unggah CSV tak dibatasi"
                  : `${numberId(currentPlan.maxUploadsPerMonth)} unggahan CSV per bulan`}
              </span>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/50">
                  Pelanggan
                </p>
                <span
                  className={`num rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
                    customersOver
                      ? "bg-[#F0A35E]/20 text-[#F7C18D]"
                      : "bg-lime/10 text-lime"
                  }`}
                >
                  {customersOver ? "Melebihi batas" : customerPercentLabel}
                </span>
              </div>
              <p className="num mt-2 font-display text-[18px] font-bold leading-none text-white">
                {numberId(billing.usage.customers)}
                <span className="text-[11px] font-medium text-white/40">
                  {" "}
                  / {numberId(currentPlan.maxCustomers)}
                </span>
              </p>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all ${
                    customersOver ? "bg-[#F0A35E]" : "bg-lime"
                  }`}
                  style={{
                    width: `${customersOver ? 100 : customerPercent}%`,
                  }}
                />
              </div>
              <p className="mt-2 text-[9.5px] leading-relaxed text-white/45">
                {customersOver
                  ? "Data lama tetap aman; impor berikutnya yang melebihi batas akan ditolak."
                  : `${numberId(remainingCustomers)} slot pelanggan tersisa.`}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/50">
                  Unggahan bulan ini
                </p>
                {currentPlan.maxUploadsPerMonth === null ? (
                  <span className="rounded-full bg-lime/10 px-1.5 py-0.5 text-[9px] font-semibold text-lime">
                    ∞
                  </span>
                ) : (
                  <span
                    className={`num rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
                      uploadsReached
                        ? "bg-[#F0A35E]/20 text-[#F7C18D]"
                        : "bg-lime/10 text-lime"
                    }`}
                  >
                    {uploadPercent}%
                  </span>
                )}
              </div>
              <p className="num mt-2 font-display text-[18px] font-bold leading-none text-white">
                {currentPlan.maxUploadsPerMonth === null
                  ? `${numberId(billing.usage.uploadsThisMonth)} unggahan`
                  : `${numberId(billing.usage.uploadsThisMonth)} / ${numberId(currentPlan.maxUploadsPerMonth)}`}
              </p>

              {currentPlan.maxUploadsPerMonth === null ? (
                <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-lime/10 px-2 py-1 text-[9.5px] font-semibold text-lime">
                  <span className="h-1 w-1 rounded-full bg-lime" />
                  Tak dibatasi
                </div>
              ) : (
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all ${
                      uploadsReached ? "bg-[#F0A35E]" : "bg-lime"
                    }`}
                    style={{ width: `${uploadPercent}%` }}
                  />
                </div>
              )}

              <p className="mt-2 text-[9.5px] leading-relaxed text-white/45">
                {currentPlan.maxUploadsPerMonth === null
                  ? "Tidak ada batas jumlah unggahan CSV per bulan."
                  : uploadsReached
                    ? `Batas ${currentPlan.maxUploadsPerMonth} unggahan bulan ini sudah tercapai.`
                    : `Sisa ${Math.max(
                        0,
                        currentPlan.maxUploadsPerMonth -
                          billing.usage.uploadsThisMonth
                      )} unggahan bulan ini.`}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-3 mt-7 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-[16px] font-bold text-ink">
            Pilih paket
          </h2>
          <p className="mt-0.5 text-[10.5px] text-muted">
            Aktivasi paket di prototype bersifat simulasi dan bisa diubah kapan
            saja.
          </p>
        </div>
        {!billing.isOwner ? (
          <span className="rounded-full bg-[#F8E9DA] px-2.5 py-1 text-[9.5px] font-semibold text-[#A65A1F]">
            Hanya owner dapat mengubah paket
          </span>
        ) : null}
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {billing.plans.map((plan) => {
          const active = plan.id === billing.currentPlanId;
          const dark = plan.recommended;

          return (
            <div
              key={plan.id}
              className={`group relative flex flex-col overflow-hidden rounded-[22px] border p-5 transition duration-200 hover:-translate-y-0.5 ${
                dark
                  ? "border-forestDeep bg-forest text-white shadow-[0_22px_45px_-28px_rgba(17,26,21,0.9)]"
                  : active
                    ? "border-forest/25 bg-white shadow-card ring-1 ring-forest/10"
                    : "border-line bg-panelSoft shadow-card hover:border-lineStrong hover:shadow-lift"
              }`}
            >
              {dark ? (
                <>
                  <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-lime/15 blur-2xl" />
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime/50 to-transparent" />
                </>
              ) : null}

              <div className="relative flex min-h-[22px] flex-wrap items-center gap-1.5">
                {dark ? (
                  <span className="rounded-full bg-lime px-2.5 py-0.5 text-[9px] font-bold text-forestDeep">
                    Pilihan utama
                  </span>
                ) : null}
                {active ? (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[9px] font-semibold ${
                      dark
                        ? "bg-white/[0.12] text-lime"
                        : "bg-forest text-white"
                    }`}
                  >
                    Paket aktif
                  </span>
                ) : null}
              </div>

              <div className="relative mt-2.5">
                <h3
                  className={`font-display text-[19px] font-bold tracking-[-0.02em] ${
                    dark ? "text-white" : "text-ink"
                  }`}
                >
                  {plan.name}
                </h3>
                <p
                  className={`mt-1 min-h-[34px] text-[10.5px] leading-relaxed ${
                    dark ? "text-white/55" : "text-muted"
                  }`}
                >
                  {plan.tagline}
                </p>

                <div className="mt-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                  <span
                    className={`num font-display text-[26px] font-bold leading-none tracking-[-0.025em] ${
                      dark ? "text-white" : "text-ink"
                    }`}
                  >
                    {rupiah(plan.price)}
                  </span>
                  <span
                    className={`text-[10px] ${
                      dark ? "text-white/45" : "text-muted"
                    }`}
                  >
                    / bulan
                  </span>
                </div>

                <div
                  className={`my-4 h-px ${
                    dark ? "bg-white/10" : "bg-line/80"
                  }`}
                />

                <ul className="space-y-2.5">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className={`flex items-start gap-2 text-[10.5px] leading-relaxed ${
                        dark ? "text-white/80" : "text-ink"
                      }`}
                    >
                      <span
                        className={`mt-px flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          dark
                            ? "bg-lime/15 text-lime"
                            : "bg-limeSoft text-forest"
                        }`}
                      >
                        <CheckIcon className="h-2.5 w-2.5" />
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative mt-6 flex flex-1 items-end">
                {active ? (
                  <span
                    className={`flex w-full items-center justify-center gap-1.5 rounded-[10px] px-4 py-2.5 text-[12px] font-semibold ${
                      dark
                        ? "bg-lime text-forestDeep"
                        : "border border-forest/15 bg-limeSoft text-forest"
                    }`}
                  >
                    <CheckIcon className="h-3.5 w-3.5" />
                    Paket saat ini
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPendingPlanId(plan.id)}
                    disabled={!billing.isOwner}
                    className={`w-full ${
                      dark
                        ? "btn-lime"
                        : active
                          ? "btn-primary"
                          : "btn-secondary"
                    } text-[12px]`}
                  >
                    {billing.isOwner ? `Aktifkan ${plan.name}` : "Hanya owner"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      <section className="mt-7 overflow-hidden rounded-[22px] border border-line bg-panelSoft shadow-card">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-display text-[15px] font-bold text-ink">
              Perbandingan fitur
            </h2>
            <p className="mt-0.5 text-[10.5px] text-muted">
              Harga dan fitur merupakan rencana model bisnis Retainly; aktivasi
              di prototype masih simulasi.
            </p>
          </div>
          <span className="rounded-full bg-[#F1EDE3] px-2.5 py-1 text-[9.5px] font-medium text-muted">
            4 paket
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[680px] w-full">
            <thead>
              <tr className="border-b border-line">
                <th className="th w-[30%]">Fitur</th>
                {billing.plans.map((plan) => (
                  <th
                    key={plan.id}
                    className={`th text-center ${
                      plan.recommended
                        ? "bg-limeSoft/45 text-forest"
                        : ""
                    }`}
                  >
                    {plan.name}
                    {plan.id === billing.currentPlanId ? (
                      <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-forest align-middle" />
                    ) : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8DC]">
              {compareRows.map((row) => (
                <tr key={row.label}>
                  <td className="td text-[11.5px] font-medium">{row.label}</td>
                  {billing.plans.map((plan) => {
                    const value = row.value(plan);
                    return (
                      <td
                        key={plan.id}
                        className={`td text-center ${
                          plan.recommended ? "bg-limeSoft/20" : ""
                        }`}
                      >
                        {typeof value === "boolean" || value === "roadmap" ? (
                          <ComparisonMark ok={value} />
                        ) : (
                          <span className="text-[11px] font-medium text-ink">
                            {value}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-3 flex flex-col gap-2 rounded-2xl border border-line/80 bg-white/45 px-4 py-3 text-[10.5px] leading-relaxed text-muted sm:flex-row sm:items-start sm:gap-2.5">
        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-limeSoft text-[9px] font-bold text-forest">
          i
        </span>
        <p>
          <strong className="font-semibold text-ink">
            Catatan batas paket.
          </strong>{" "}
          Batas jumlah pelanggan dicek saat impor CSV; batas unggahan dihitung
          per bulan kalender. Menurunkan paket tidak menghapus data lama — data
          tetap dapat dilihat, tetapi impor berikutnya wajib memenuhi batas
          paket aktif.
        </p>
      </div>

      {pendingPlan
        ? createPortal(
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Tutup dialog"
            className="absolute inset-0 bg-forestDeep/55 backdrop-blur-sm"
            onClick={() => {
              if (!saving) setPendingPlanId(null);
            }}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Aktifkan paket ${pendingPlan.name}`}
            className="relative w-full max-w-[460px] overflow-hidden rounded-[24px] border border-line bg-cream shadow-lift"
          >
            <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5">
              <div className="flex items-start gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                    pendingPlan.recommended
                      ? "bg-forest text-lime"
                      : "bg-limeSoft text-forest"
                  }`}
                >
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 7h16v10H4zM4 11h16M8 15h3"
                    />
                  </svg>
                </span>
                <div>
                  <h2 className="font-display text-[17px] font-bold leading-tight text-ink">
                    {isDowngrade
                      ? `Turunkan ke paket ${pendingPlan.name}?`
                      : `Aktifkan paket ${pendingPlan.name}?`}
                  </h2>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                    Konfirmasi perubahan paket untuk workspace ini.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                disabled={saving}
                onClick={() => setPendingPlanId(null)}
                className="rounded-lg p-1.5 text-muted transition hover:bg-soft hover:text-ink"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <div className="mx-5 rounded-2xl border border-line bg-white/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">
                    {isDowngrade ? "Paket baru" : "Paket yang dipilih"}
                  </p>
                  <p className="mt-0.5 font-display text-[16px] font-bold text-ink">
                    {pendingPlan.name}
                  </p>
                </div>
                <p className="num font-display text-[18px] font-bold text-ink">
                  {rupiah(pendingPlan.price)}
                  <span className="text-[10px] font-medium text-muted">
                    {" "}
                    / bln
                  </span>
                </p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#F4F1E8] px-3 py-2">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Pelanggan
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-ink">
                    Maks {numberId(pendingPlan.maxCustomers)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F4F1E8] px-3 py-2">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Unggahan CSV
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-ink">
                    {pendingPlan.maxUploadsPerMonth === null
                      ? "Tak dibatasi"
                      : `${numberId(pendingPlan.maxUploadsPerMonth)}× / bulan`}
                  </p>
                </div>
              </div>
            </div>

            <div className="mx-5 mt-3 flex items-start gap-2 rounded-xl border border-[#D6E2CC] bg-limeSoft/55 px-3.5 py-2.5 text-[10px] leading-relaxed text-forest">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/70 text-[9px] font-bold">
                i
              </span>
              <span>
                Mode demo: tidak ada pembayaran sungguhan. Status paket
                workspace langsung berubah setelah konfirmasi.
              </span>
            </div>

            {pendingCustomerOver ? (
              <div className="mx-5 mt-3 rounded-xl border border-[#EAD3BE] bg-[#F8E9DA] px-3.5 py-2.5 text-[10px] leading-relaxed text-[#8A4B18]">
                Data saat ini ({numberId(billing.usage.customers)} pelanggan)
                melebihi batas paket {pendingPlan.name} (
                {numberId(pendingPlan.maxCustomers)} pelanggan). Data lama tetap
                tersimpan, tetapi unggahan berikutnya yang melebihi batas akan
                ditolak.
              </div>
            ) : null}

            {pendingUploadReached ? (
              <div className="mx-5 mt-3 rounded-xl border border-[#EAD3BE] bg-[#F8E9DA] px-3.5 py-2.5 text-[10px] leading-relaxed text-[#8A4B18]">
                Unggahan bulan ini sudah mencapai batas paket {pendingPlan.name}{" "}
                ({pendingPlan.maxUploadsPerMonth} per bulan). Unggahan berikutnya
                akan ditolak hingga bulan depan.
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-line/80 px-5 py-4">
              <button
                type="button"
                className="btn-secondary"
                disabled={saving}
                onClick={() => setPendingPlanId(null)}
              >
                Batalkan
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={saving}
                onClick={confirmPlan}
              >
                {saving ? "Mengaktifkan…" : `Aktifkan ${pendingPlan.name}`}
              </button>
            </div>
          </div>
        </div>,
            document.body
          )
        : null}

      {notice ? <Toast message={notice} onClose={() => setNotice(null)} /> : null}
    </>
  );
}
