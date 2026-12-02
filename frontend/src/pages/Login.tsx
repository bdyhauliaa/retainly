import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { AuthResponse } from "../types";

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
      const data = await api.post<AuthResponse>("/auth/login", {
        email,
        password,
      });
      signIn(data.token, data.workspace, data.user.email);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      <div className="hidden w-1/2 flex-col justify-between bg-ink-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold">
            R
          </span>
          <span className="text-lg font-bold">Retainly</span>
        </div>

        <div className="max-w-md">
          <h1 className="text-3xl font-bold leading-tight">
            Ubah data transaksi jadi pelanggan yang kembali.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Unggah file transaksi, dan Retainly akan menunjukkan siapa pelanggan
            yang berisiko pergi, berapa nilai mereka, dan apa yang harus dilakukan
            minggu ini.
          </p>

          <ul className="mt-8 space-y-3 text-sm text-slate-300">
            {[
              "Segmentasi RFM otomatis",
              "Skor risiko churn per pelanggan",
              "Rekomendasi win-back siap kirim",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600/20 text-[10px] text-brand-300">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-500">
          Retainly — proyek Business Intelligence 2026
        </p>
      </div>

      <div className="flex w-full items-center justify-center px-6 py-12 lg:w-1/2">
        <form onSubmit={handleSubmit} className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
              R
            </span>
            <h1 className="mt-3 text-xl font-bold text-slate-900">Retainly</h1>
          </div>

          <h2 className="text-2xl font-bold text-slate-900">Masuk ke workspace</h2>
          <p className="mt-1 text-sm text-slate-500">
            Gunakan akun demo di bawah untuk mencoba.
          </p>

          {error ? (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                className="input"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                className="input"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn-primary mt-6 w-full" disabled={loading}>
            {loading ? "Memproses…" : "Masuk"}
          </button>

          <p className="mt-5 text-center text-sm text-slate-500">
            Belum punya akun?{" "}
            <Link to="/register" className="font-semibold text-brand-600">
              Daftar
            </Link>
          </p>

          <div className="mt-6 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-500">
            Akun demo: <strong>demo@retainly.id</strong> / <strong>retainly123</strong>
          </div>
        </form>
      </div>
    </div>
  );
}
