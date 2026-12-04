import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ErrorNote } from "../components/Ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { AuthResponse } from "../types";

const FEATURES = [
  "Segmentasi RFM otomatis",
  "Skor risiko churn per pelanggan",
  "Rekomendasi win-back siap kirim",
];

export function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("demo@retainly.id");
  const [password, setPassword] = useState("retainly123");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await api.post<AuthResponse>("/auth/login", { email, password });
      signIn(data.token, data.workspace, data.user.email);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk");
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
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #C9EA8D 0%, transparent 70%)" }}
        />

        <div className="relative flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime text-[13px] font-bold text-forestDeep shadow-[0_10px_30px_-12px_rgba(201,234,141,0.9)]">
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
            Customer retention analytics
          </span>
          <h1 className="mt-6 font-display text-[34px] font-bold leading-[1.15]">
            Pelanggan yang kembali
            <br />
            adalah pertumbuhan.
          </h1>
          <p className="mt-4 max-w-sm text-[12px] leading-relaxed text-white/55">
            Ubah data transaksi menjadi segmen pelanggan, risiko churn, dan pesan
            retensi yang tepat sasaran.
          </p>

          <div className="mt-9 flex h-32 max-w-[300px] items-end gap-2">
            {[38, 60, 46, 84, 64, 92, 78].map((height, index) => (
              <span
                key={index}
                className="flex-1 rounded-t-md transition-all"
                style={{
                  height: `${height}%`,
                  background: index === 5 ? "#C9EA8D" : "rgba(255,255,255,0.18)",
                }}
              />
            ))}
          </div>
        </div>

        <div className="relative space-y-2.5">
          {FEATURES.map((feature) => (
            <div key={feature} className="flex items-center gap-2.5 text-[11px] text-white/70">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10">
                <svg className="h-3 w-3 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
                </svg>
              </span>
              {feature}
            </div>
          ))}
          <p className="pt-4 text-[9.5px] text-white/35">© 2026 Retainly</p>
        </div>
      </aside>

      <main className="flex flex-1 items-center justify-center bg-panelSoft px-6 py-10">
        <form onSubmit={handleSubmit} className="w-full max-w-[380px]">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime text-[13px] font-bold text-forestDeep">
              R
            </span>
            <span className="text-[13px] font-bold tracking-[0.1em] text-ink">RETAINLY</span>
          </div>

          <h2 className="font-display text-[28px] font-bold leading-tight text-ink">
            Selamat datang kembali
          </h2>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            Masuk untuk melanjutkan pemantauan retensi toko Anda.
          </p>

          {error ? (
            <div className="mt-5">
              <ErrorNote message={error} />
            </div>
          ) : null}

          <label className="label mt-7" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="input"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@toko.com"
            required
          />

          <label className="label mt-4" htmlFor="password">
            Kata sandi
          </label>
          <input
            id="password"
            type="password"
            className="input"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            required
          />

          <button type="submit" className="btn-primary mt-6 w-full py-3" disabled={loading}>
            {loading ? "Memproses…" : "Masuk ke workspace"}
          </button>

          <div className="mt-5 rounded-xl border border-line bg-white px-4 py-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                Akun demo
              </p>
              <button
                type="button"
                className="text-[10px] font-semibold text-royal"
                onClick={() => {
                  setEmail("demo@retainly.id");
                  setPassword("retainly123");
                }}
              >
                Isi otomatis
              </button>
            </div>
            <p className="mt-1.5 font-mono text-[10.5px] text-[#4F5A51]">
              demo@retainly.id · retainly123
            </p>
          </div>

          <p className="mt-5 text-center text-[11px] text-muted">
            Belum punya akun?{" "}
            <Link to="/register" className="font-semibold text-royal">
              Daftar workspace
            </Link>
          </p>
        </form>
      </main>
      </div>
    </div>
  );
}
