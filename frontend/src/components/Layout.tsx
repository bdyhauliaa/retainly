import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

type NavItem = { to: string; label: string; icon: string };

const PRIMARY: NavItem[] = [
  { to: "/", label: "Ringkasan", icon: "M3 12h4l3 7 4-14 3 7h4" },
  { to: "/segments", label: "Segmentasi & CLV", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  {
    to: "/churn",
    label: "Churn",
    icon: "M12 9v4m0 4h.01M10.3 3.9 2.4 17.4A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z",
  },
  {
    to: "/customers",
    label: "Pelanggan",
    icon: "M16 19v-1a4 4 0 0 0-8 0v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  },
];

const SECONDARY: NavItem[] = [
  {
    to: "/import",
    label: "Impor Data",
    icon: "M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3",
  },
  {
    to: "/recommendations",
    label: "Rekomendasi",
    icon: "M12 3l2.1 4.9L19 9l-4.9 2.1L12 16l-2.1-4.9L5 9l4.9-1.1L12 3Z",
  },
  {
    to: "/settings",
    label: "Pengaturan",
    icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0-11 1.2 2.1 2.4.6 2-1.4 2.1 3.6-1.6 1.9.3 2.4 1.9 1.6-2.1 3.6-2.4-.6-1.8 1.6L12 21l-1.9-1.6-2.4.6-2.1-3.6 1.9-1.6.3-2.4-1.6-1.9 2.1-3.6 2 1.4 2.4-.6L12 4Z",
  },
  {
    to: "/pricing",
    label: "Paket & Harga",
    icon: "M4 7h16v10H4zM4 11h16M8 15h3",
  },
];

const GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "Analitik", items: PRIMARY },
  { label: "Kelola", items: SECONDARY },
];

const NavIcon = ({ path }: { path: string }) => (
  <svg
    className="h-[14px] w-[14px] shrink-0"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.85}
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

function isActivePath(pathname: string, to: string) {
  return to === "/" ? pathname === "/" : pathname.startsWith(to);
}

const planName = (plan: string | undefined) => {
  const value = plan || "growth";
  return value.charAt(0).toUpperCase() + value.slice(1);
};

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-lime shadow-[inset_0_0_0_1px_rgba(17,26,21,0.12)]">
        <span className="h-2 w-2 rounded-full bg-forestDeep" />
      </span>
      <span className="font-display text-[15px] font-extrabold tracking-[-0.04em] text-ink">
        retainly
      </span>
    </div>
  );
}

function DrawerNav({ onNavigate }: { onNavigate: () => void }) {
  const { workspace, email, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate("/login");
  };

  return (
    <div className="flex h-full flex-col px-4 py-5">
      <div className="flex items-center justify-between">
        <Brand />
        <button
          type="button"
          onClick={onNavigate}
          aria-label="Tutup menu"
          className="rounded-lg p-1.5 text-muted hover:bg-soft hover:text-ink"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <nav className="mt-7 flex-1 space-y-6 overflow-y-auto">
        {GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12px] transition ${
                      isActive
                        ? "bg-ink font-semibold text-white"
                        : "text-[#4F5A51] hover:bg-white/60 hover:text-ink"
                    }`
                  }
                >
                  <NavIcon path={item.icon} />
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-4 rounded-2xl border border-line bg-panelSoft p-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFB96B] text-[11px] font-bold text-[#3A2712]">
            {(workspace?.name ?? "R").slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-ink">
              {workspace?.name ?? "Workspace"}
            </p>
            <p className="truncate text-[9.5px] text-muted">{email}</p>
            <span className="mt-1 inline-flex rounded-full bg-limeSoft px-2 py-0.5 text-[9px] font-semibold text-forest">
              Paket {planName(workspace?.plan)}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-white py-1.5 text-[10.5px] font-medium text-muted transition hover:text-ink"
        >
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 17l5-5-5-5M20 12H9M12 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h7" />
          </svg>
          Keluar
        </button>
      </div>
    </div>
  );
}

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const { workspace, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMenuOpen(false);
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const moreActive = SECONDARY.some((item) => isActivePath(location.pathname, item.to));

  return (
    <div className="forest-canvas min-h-screen p-2.5 sm:p-4 lg:p-5">
      <div className="app-panel mx-auto w-full max-w-[1360px] min-h-[calc(100vh-1.25rem)] p-2.5 sm:min-h-[calc(100vh-2rem)] sm:p-3 lg:min-h-[calc(100vh-2.5rem)] lg:p-3.5">
        <header className="relative z-40 flex items-center gap-2.5 px-1 py-1.5 sm:px-2">
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu"
              aria-expanded={menuOpen}
              className="rounded-xl border border-line bg-panelSoft p-2 text-ink"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>

          <nav className="ml-3 hidden items-center gap-1 rounded-full bg-white/40 p-1 lg:flex">
            {PRIMARY.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                    isActive
                      ? "bg-ink text-white shadow-[0_8px_16px_-10px_rgba(17,26,21,0.8)]"
                      : "text-[#4F5A51] hover:bg-white/70 hover:text-ink"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((open) => !open)}
                aria-expanded={moreOpen}
                className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                  moreActive
                    ? "bg-ink text-white"
                    : "text-[#4F5A51] hover:bg-white/70 hover:text-ink"
                }`}
              >
                Lainnya
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {moreOpen ? (
                <div className="absolute right-0 top-[calc(100%+8px)] w-48 overflow-hidden rounded-2xl border border-line bg-panelSoft p-1.5 shadow-lift">
                  {SECONDARY.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-xl px-3 py-2 text-[11px] font-medium transition ${
                          isActive
                            ? "bg-ink text-white"
                            : "text-[#4F5A51] hover:bg-white/70 hover:text-ink"
                        }`
                      }
                    >
                      <NavIcon path={item.icon} />
                      {item.label}
                    </NavLink>
                  ))}
                  <div className="mt-1 border-t border-line pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        signOut();
                        navigate("/login");
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[11px] font-medium text-muted transition hover:bg-white/70 hover:text-ink"
                    >
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 17l5-5-5-5M20 12H9M12 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h7" />
                      </svg>
                      Keluar
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </nav>

          <div className="ml-auto flex items-center gap-2.5">
            <div className="hidden text-right sm:block">
              <p className="max-w-[180px] truncate text-[11px] font-semibold leading-tight text-ink">
                {workspace?.name ?? "Workspace"}
              </p>
              <p className="text-[9px] uppercase tracking-[0.12em] text-muted">
                Owner · Paket {planName(workspace?.plan)}
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFB96B] text-[11px] font-bold text-[#3A2712]">
              {(workspace?.name ?? "R").slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>

        <main className="px-1 pb-2 pt-4 sm:px-3 sm:pt-5">
          <div key={location.pathname} className="page-enter">
            <Outlet />
          </div>
        </main>
      </div>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-forestDeep/55 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          />
          <div
            className="absolute inset-y-0 left-0 w-[286px] bg-cream shadow-lift"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
          >
            <DrawerNav onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
