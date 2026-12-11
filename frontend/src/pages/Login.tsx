import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthPhotoPanel } from "../components/AuthPhotoPanel";
import { ErrorNote } from "../components/Ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { AuthResponse } from "../types";

const DEMO_EMAIL = "kelompok03@retainly.id";
const DEMO_PASSWORD = "retainly123";

export function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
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
        <AuthPhotoPanel />

        <main className="flex flex-1 items-center justify-center bg-panelSoft px-6 py-10">
          <form onSubmit={handleSubmit} className="w-full max-w-[400px]">
            <Link
              to="/"
              className="mb-7 inline-flex items-center gap-1.5 text-[11px] font-medium text-muted transition hover:text-ink"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Kembali ke beranda
            </Link>

            <h2 className="font-display text-[30px] font-bold leading-tight tracking-[-0.03em] text-ink">
              Selamat datang kembali
            </h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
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
              className="input text-[13px]"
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
              className="input text-[13px]"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              required
            />

            <button type="submit" className="btn-primary mt-6 w-full py-3 text-[13px]" disabled={loading}>
              {loading ? "Memproses…" : "Masuk ke workspace"}
            </button>

            <div className="mt-5 rounded-xl border border-line bg-white px-4 py-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Akun demo
                </p>
                <button
                  type="button"
                  className="text-[10.5px] font-semibold text-royal"
                  onClick={() => {
                    setEmail(DEMO_EMAIL);
                    setPassword(DEMO_PASSWORD);
                  }}
                >
                  Isi otomatis
                </button>
              </div>
              <p className="mt-1.5 font-mono text-[11px] text-[#4F5A51]">
                {DEMO_EMAIL} · {DEMO_PASSWORD}
              </p>
            </div>

            <p className="mt-5 text-center text-[12px] text-muted">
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
