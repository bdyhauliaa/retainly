import { useEffect, type ReactNode } from "react";

const toneStyles: Record<string, { value: string; icon: string }> = {
  default: { value: "text-ink", icon: "bg-royalSoft text-royal" },
  warning: { value: "text-ember", icon: "bg-[#F8E9DA] text-[#A65A1F]" },
  success: { value: "text-ok", icon: "bg-[#E7F0DF] text-[#2F6B47]" },
  info: { value: "text-slateblue", icon: "bg-[#E4EDE3] text-slateblue" },
};

export function KpiCard({
  label,
  value,
  tone = "default",
  hint,
  icon,
  spark,
  sparkTone = "royal",
}: {
  label: string;
  value: string;
  tone?: "default" | "warning" | "success" | "info";
  hint?: string;
  icon?: ReactNode;
  spark?: number[];
  sparkTone?: "royal" | "ember" | "ok";
}) {
  const styles = toneStyles[tone] ?? toneStyles.default;
  const sparkColor =
    sparkTone === "ember" ? "#D9772F" : sparkTone === "ok" ? "#3C7A54" : "#2F5D45";

  let points = "";
  if (spark && spark.length > 1) {
    const min = Math.min(...spark);
    const max = Math.max(...spark);
    const range = max - min || 1;
    points = spark
      .map((value, index) => {
        const x = (index / (spark.length - 1)) * 120;
        const y = 33 - ((value - min) / range) * 27;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }

  return (
    <div className="card card-hover relative overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.09em] text-muted">
            {label}
          </p>
          <p className={`num mt-2 font-display text-[26px] font-bold leading-none tracking-[-0.02em] ${styles.value}`}>
            {value}
          </p>
        </div>
        {icon ? (
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${styles.icon}`}
          >
            {icon}
          </span>
        ) : null}
      </div>

      {hint ? <p className="mt-2 text-[10.5px] leading-relaxed text-muted">{hint}</p> : null}

      {points ? (
        <svg
          className="mt-3 h-7 w-full"
          viewBox="0 0 120 36"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon
            points={`0,36 ${points} 120,36`}
            fill={sparkColor}
            fillOpacity="0.08"
          />
          <polyline
            points={points}
            fill="none"
            stroke={sparkColor}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      ) : null}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

const AVATAR_COLORS = ["#2F5D45", "#3C7A54", "#D9772F", "#7A9A5A", "#4E6B57", "#A65A1F"];

const initialsOf = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

export function Avatar({
  name,
  size = "md",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = {
    sm: "h-7 w-7 text-[9px]",
    md: "h-9 w-9 text-[10.5px]",
    lg: "h-12 w-12 text-sm",
  };
  const color =
    AVATAR_COLORS[
      [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATAR_COLORS.length
    ];

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${sizes[size]}`}
      style={{ background: color }}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <div className="relative mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-royalSoft text-royal">
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h10M4 17h7" />
        </svg>
        <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-gold" />
      </div>
      <h2 className="font-display text-[15px] font-bold text-ink">{title}</h2>
      <p className="max-w-sm text-[11.5px] leading-relaxed text-muted">{description}</p>
      {action}
    </div>
  );
}

export function Spinner({ label = "Memuat…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-16 text-[11.5px] text-muted">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-royal" />
      {label}
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function TableSkeleton({ rows = 6, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, row) => (
        <div key={row} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
          {Array.from({ length: columns }).map((_, column) => (
            <Skeleton
              key={column}
              className={`h-4 ${column === 0 ? "w-3/4" : "w-1/2"}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ErrorNote({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E8C9C6] bg-[#F7E3E1] px-4 py-3 text-[11.5px] text-[#B42318]">
      <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.3 3.9 2.4 17.4A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      </svg>
      <span className="flex-1">{message}</span>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-[#D9B3AF] bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#B42318]"
        >
          Coba lagi
        </button>
      ) : null}
    </div>
  );
}

export function Toast({
  message,
  tone = "success",
  onClose,
}: {
  message: string;
  tone?: "success" | "error" | "info";
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3600);
    return () => clearTimeout(timer);
  }, [onClose, message]);

  const styles =
    tone === "error"
      ? "border-[#E8C9C6] bg-[#F7E3E1] text-[#B42318]"
      : tone === "info"
        ? "border-[#D6E2CC] bg-[#EAF0E4] text-slateblue"
        : "border-[#C9DFBE] bg-[#E7F0DF] text-[#2F6B47]";

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 sm:bottom-7 sm:right-7">
      <div
        className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border px-4 py-3 text-[11.5px] font-medium shadow-lift ${styles}`}
        role="status"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/70">
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
            <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
          </svg>
        </span>
        {message}
      </div>
    </div>
  );
}
