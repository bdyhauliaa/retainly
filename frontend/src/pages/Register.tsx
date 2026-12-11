import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthPhotoPanel } from "../components/AuthPhotoPanel";
import { ErrorNote } from "../components/Ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { AuthResponse } from "../types";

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
              Buat workspace
            </h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
              Satu akun untuk satu toko. Data Anda terpisah dari workspace lain.
            </p>

            {error ? (
              <div className="mt-5">
                <ErrorNote message={error} />
              </div>
            ) : null}

            <label className="label mt-7" htmlFor="workspaceName">
              Nama toko
            </label>
            <input
              id="workspaceName"
              className="input text-[13px]"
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
              className="input text-[13px]"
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
              className="input text-[13px]"
              placeholder="Minimal 6 karakter"
              aria-label="Kata sandi"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={6}
            />

            <button type="submit" className="btn-primary mt-6 w-full py-3 text-[13px]" disabled={loading}>
              {loading ? "Memproses…" : "Buat workspace"}
            </button>

            <p className="mt-5 text-center text-[12px] text-muted">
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
