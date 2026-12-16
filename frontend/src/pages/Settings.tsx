import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ErrorNote, PageHeader, Spinner, Toast } from "../components/Ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type {
  SettingsResponse,
  UpdateSettingsResponse,
  WorkspaceSettings,
} from "../types";

type FormState = {
  churnMultiplier: string;
  clvMarginPercent: string;
  clvLifespanMonths: string;
};

const toForm = (settings: WorkspaceSettings): FormState => ({
  churnMultiplier: String(settings.churnMultiplier),
  clvMarginPercent: String(Math.round(settings.clvMargin * 100)),
  clvLifespanMonths: String(settings.clvLifespanMonths),
});

const numberValue = (value: string): number =>
  Number(value.trim().replace(",", "."));

export function Settings() {
  const { workspace } = useAuth();
  const planName = workspace?.plan
    ? workspace.plan.charAt(0).toUpperCase() + workspace.plan.slice(1)
    : "Growth";
  const [saved, setSaved] = useState<WorkspaceSettings | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get<SettingsResponse>("/settings")
      .then((data) => {
        setSaved(data.settings);
        setForm(toForm(data.settings));
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  const validation = useMemo(() => {
    if (!form) return null;

    const churnMultiplier = numberValue(form.churnMultiplier);
    const marginPercent = numberValue(form.clvMarginPercent);
    const clvLifespanMonths = numberValue(form.clvLifespanMonths);

    if (
      !Number.isFinite(churnMultiplier) ||
      churnMultiplier < 1 ||
      churnMultiplier > 10
    ) {
      return "Pengali churn harus antara 1 dan 10.";
    }
    if (!Number.isFinite(marginPercent) || marginPercent < 0 || marginPercent > 100) {
      return "Margin CLV harus antara 0% dan 100%.";
    }
    if (
      !Number.isFinite(clvLifespanMonths) ||
      !Number.isInteger(clvLifespanMonths) ||
      clvLifespanMonths < 1 ||
      clvLifespanMonths > 60
    ) {
      return "Lifespan CLV harus bilangan bulat antara 1 dan 60 bulan.";
    }

    return null;
  }, [form]);

  const patch = useMemo(() => {
    if (!saved || !form || validation) return {};

    const next: Partial<WorkspaceSettings> = {};
    const churnMultiplier = numberValue(form.churnMultiplier);
    const clvMargin = Math.round(numberValue(form.clvMarginPercent)) / 100;
    const clvLifespanMonths = Math.round(numberValue(form.clvLifespanMonths));

    if (churnMultiplier !== saved.churnMultiplier) {
      next.churnMultiplier = churnMultiplier;
    }
    if (clvMargin !== saved.clvMargin) {
      next.clvMargin = clvMargin;
    }
    if (clvLifespanMonths !== saved.clvLifespanMonths) {
      next.clvLifespanMonths = clvLifespanMonths;
    }

    return next;
  }, [saved, form, validation]);

  const hasChanges = Object.keys(patch).length > 0;

  const update = (field: keyof FormState, value: string) => {
    setNotice(null);
    setForm((current) => (current ? { ...current, [field]: value } : current));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!hasChanges || saving) return;

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const result = await api.patch<UpdateSettingsResponse>("/settings", patch);
      setSaved(result.settings);
      setForm(toForm(result.settings));
      setNotice(
        `Pengaturan disimpan. ${result.recomputedCustomers} pelanggan dihitung ulang.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan pengaturan");
    } finally {
      setSaving(false);
    }
  };

  if (error && !form) return <ErrorNote message={error} />;
  if (!form) return <Spinner />;

  return (
    <>
      <PageHeader
        title="Pengaturan"
        description="Atur ambang churn dan asumsi CLV untuk seluruh analitik workspace."
        action={
          <Link to="/pricing" className="btn-secondary">
            Paket & Harga
          </Link>
        }
      />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-white/70 px-4 py-3 text-[10.5px] text-muted">
        <span>
          Paket aktif{" "}
          <strong className="font-semibold text-ink">{planName}</strong> · kelola
          paket dan lihat batas penggunaan di halaman Paket & Harga.
        </span>
        <Link
          to="/pricing"
          className="font-semibold text-forest hover:underline"
        >
          Lihat paket →
        </Link>
      </div>

      <form onSubmit={handleSubmit}>
        {error ? (
          <div className="mb-3">
            <ErrorNote message={error} />
          </div>
        ) : null}

        <div className="grid gap-3 lg:grid-cols-2">
          <div className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F8E9DA] text-[#A65A1F]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.3 3.9 2.4 17.4A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z" />
                </svg>
              </span>
              <div>
                <h2 className="font-display text-[14px] font-bold text-ink">Risiko churn</h2>
                <p className="text-[10px] text-muted">Ambang batas status pelanggan</p>
              </div>
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
              Pelanggan dianggap churn setelah melewati beberapa kali interval order
              rata-ratanya.
            </p>

            <div className="mt-4 max-w-xs">
              <label className="label" htmlFor="churnMultiplier">
                Pengali interval churn
              </label>
              <input
                id="churnMultiplier"
                type="number"
                min={1}
                max={10}
                step={0.5}
                className="input"
                value={form.churnMultiplier}
                onChange={(event) => update("churnMultiplier", event.target.value)}
              />
              <p className="mt-1.5 text-[10px] text-muted">1–10× interval order.</p>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-royalSoft text-royal">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 19V9m5 10V5m5 14v-7m5 7V3" />
                </svg>
              </span>
              <div>
                <h2 className="font-display text-[14px] font-bold text-ink">Nilai pelanggan</h2>
                <p className="text-[10px] text-muted">Asumsi estimasi CLV</p>
              </div>
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
              Asumsi dipakai saat menghitung estimasi CLV seluruh pelanggan.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="clvMargin">
                  Margin keuntungan
                </label>
                <div className="relative">
                  <input
                    id="clvMargin"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    className="input pr-8"
                    value={form.clvMarginPercent}
                    onChange={(event) => update("clvMarginPercent", event.target.value)}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted">
                    %
                  </span>
                </div>
              </div>

              <div>
                <label className="label" htmlFor="clvLifespanMonths">
                  Lifespan pelanggan
                </label>
                <div className="relative">
                  <input
                    id="clvLifespanMonths"
                    type="number"
                    min={1}
                    max={60}
                    step={1}
                    className="input pr-14"
                    value={form.clvLifespanMonths}
                    onChange={(event) => update("clvLifespanMonths", event.target.value)}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted">
                    bulan
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {validation ? (
          <p className="mt-3 text-[10.5px] text-[#B42318]">{validation}</p>
        ) : (
          <p className="mt-3 text-[10.5px] text-muted">
            Menyimpan pengaturan akan menghitung ulang RFM, churn, dan CLV dari
            agregat pelanggan yang sudah ada.
          </p>
        )}

        <div className="sticky bottom-4 z-20 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/90 px-4 py-3 shadow-lift backdrop-blur">
          <span className="text-[10.5px] text-muted">
            {hasChanges ? "Ada perubahan yang belum disimpan." : "Semua perubahan tersimpan."}
          </span>
          <div className="flex items-center gap-2">
            {hasChanges ? (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  if (saved) setForm(toForm(saved));
                  setNotice(null);
                }}
                disabled={saving}
              >
                Batalkan
              </button>
            ) : null}
            <button
              type="submit"
              className="btn-primary"
              disabled={!hasChanges || saving || Boolean(validation)}
            >
              {saving ? "Menyimpan…" : "Simpan pengaturan"}
            </button>
          </div>
        </div>
      </form>

      {notice ? <Toast message={notice} onClose={() => setNotice(null)} /> : null}
    </>
  );
}
