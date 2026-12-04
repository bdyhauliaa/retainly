import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ErrorNote } from "../components/Ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { AuthResponse } from "../types";

const STEPS = [
  ["01", "Buat workspace", "Satu akun untuk satu toko."],
  ["02", "Impor transaksi", "CSV dibersihkan dan dihitung otomatis."],
  ["03", "Mulai retensi", "Lihat segmen, risiko churn, dan rekomendasi."],
];

export function Register() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await api.post<AuthResponse>("/auth/register", {
        workspaceName,
        email,
        password,
      });
      signIn(data.token, data.workspace, data.user.email);
      navigate("/import");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mendaftar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forest-canvas min-h-screen p-3 sm:p-6">
      <div className="app-panel mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[1220px] overflow-hidden sm:min-h-[calc(100vh-3rem)]">
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden border-r border-white/5 bg-navy px-12 py-10 text-white lg:flex">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-40 blur-3xl"
          style={{ background: "radial-gradient(circle, #2F5D45 0%, transparent 70%)" }}
        />
        <div className="relative flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime text-[13px] font-bold text-forestDeep">
            R
          </span>
          <div>
            <p className="text-[13px] font-bold tracking-[0.1em]">RETAINLY</p>
            <p className="text-[9px] uppercase tracking-[0.16em] text-white/40">
              Retention workspace
            </p>
          </div>
        </div>

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-medium text-white/70">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            Mulai dalam 3 langkah
          </span>
          <h1 className="mt-6 font-display text-[32px] font-bold leading-[1.18]">
            Siapkan workspace
            <br />
            retensi toko Anda.
          </h1>

          <div className="mt-8 space-y-4">
            {STEPS.map(([number, title, description]) => (
              <div key={number} className="flex gap-3">
                <span className="num text-[11px] font-bold text-gold/80">{number}</span>
                <div>
                  <p className="text-[12px] font-semibold">{title}</p>
                  <p className="text-[10.5px] text-white/50">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-[9.5px] text-white/35">© 2026 Retainly</p>
      </aside>

      <main className="flex flex-1 items-center justify-center bg-panelSoft px-6 py-10">
        <form onSubmit={handleSubmit} className="w-full max-w-[400px]">
          <div className="mb-7 flex items-center gap-2 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime text-[13px] font-bold text-forestDeep">
              R
            </span>
            <span className="text-[13px] font-bold tracking-[0.1em] text-ink">RETAINLY</span>
          </div>

          <h2 className="font-display text-[28px] font-bold leading-tight text-ink">
            Buat workspace
          </h2>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            Satu akun untuk satu toko. Data Anda terpisah dari workspace lain.
          </p>

          {error ? (
            <div className="mt-5">
              <ErrorNote message={error} />
            </div>
          ) : null}

          <label className="label mt-6" htmlFor="workspaceName">
            Nama toko
          </label>
          <input
            id="workspaceName"
            className="input"
            placeholder="Glow Skincare"
            aria-label="Nama toko"
            value={workspaceName}
            onChange={(event) => setWorkspaceName(event.target.value)}
            required
            minLength={2}
          />

          <label className="label mt-4" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="input"
            placeholder="nama@toko.com"
            aria-label="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label className="label mt-4" htmlFor="password">
            Kata sandi
          </label>
          <input
            id="password"
            type="password"
            className="input"
            placeholder="Minimal 6 karakter"
            aria-label="Kata sandi"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={6}
          />

          <button type="submit" className="btn-primary mt-6 w-full py-3" disabled={loading}>
            {loading ? "Memproses…" : "Buat workspace"}
          </button>

          <p className="mt-5 text-center text-[11px] text-muted">
            Sudah punya akun?{" "}
            <Link to="/login" className="font-semibold text-royal">
              Masuk
            </Link>
          </p>
        </form>
      </main>
      </div>
    </div>
  );
}
