import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

const NAV = [
  { to: "/", label: "Dashboard", icon: "M3 12h4l3 7 4-14 3 7h4" },
  { to: "/import", label: "Impor Data", icon: "M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" },
  { to: "/customers", label: "Pelanggan", icon: "M16 19v-1a4 4 0 0 0-8 0v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" },
  { to: "/segments", label: "Segmen", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { to: "/clv", label: "Nilai Pelanggan", icon: "M4 19V9m5 10V5m5 14v-7m5 7V3" },
  { to: "/recommendations", label: "Rekomendasi", icon: "M12 3l2.1 4.9L19 9l-4.9 2.1L12 16l-2.1-4.9L5 9l4.9-1.1L12 3Z" },
];

export function Layout() {
  const { workspace, email, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate("/login");
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-60 flex-col bg-ink-900 px-4 py-6 text-slate-300 md:flex">
        <div className="mb-8 px-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
              R
            </span>
            <div>
              <p className="text-sm font-bold text-white">Retainly</p>
              <p className="text-[10px] uppercase tracking-wide text-slate-500">
                Retention workspace
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  isActive
                    ? "bg-brand-600/15 text-white"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                }`
              }
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
              </svg>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-6 rounded-lg bg-white/5 p-3">
          <p className="truncate text-xs font-semibold text-slate-200">
            {workspace?.name ?? "Workspace"}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">{email}</p>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-3 w-full rounded-md border border-white/10 px-2 py-1.5 text-xs text-slate-300 transition hover:bg-white/10"
          >
            Keluar
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
              R
            </span>
            <span className="text-sm font-bold text-slate-900">Retainly</span>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="text-xs font-semibold text-slate-500"
          >
            Keluar
          </button>
        </header>

        <div className="border-b border-slate-200 bg-white px-4 py-2 md:hidden">
          <nav className="flex gap-1 overflow-x-auto">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${
                    isActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-slate-500"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
