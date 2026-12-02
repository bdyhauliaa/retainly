import type { ReactNode } from "react";

const SEGMENT_STYLES: Record<string, string> = {
  Champions: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Loyal: "bg-sky-50 text-sky-700 ring-sky-200",
  Potential: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  "At Risk": "bg-amber-50 text-amber-700 ring-amber-200",
  Hibernating: "bg-slate-100 text-slate-600 ring-slate-200",
};

const CHURN_STYLES: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "at-risk": "bg-amber-50 text-amber-700 ring-amber-200",
  churn: "bg-rose-50 text-rose-700 ring-rose-200",
};

const CHURN_LABEL: Record<string, string> = {
  active: "Aktif",
  "at-risk": "Berisiko",
  churn: "Churn",
};

export function SegmentBadge({ segment }: { segment: string }) {
  const style = SEGMENT_STYLES[segment] ?? SEGMENT_STYLES.Hibernating;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style}`}
    >
      {segment}
    </span>
  );
}

export function ChurnBadge({ status }: { status: string }) {
  const style = CHURN_STYLES[status] ?? CHURN_STYLES.active;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style}`}
    >
      {CHURN_LABEL[status] ?? status}
    </span>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "info";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-slate-100 text-slate-600 ring-slate-200",
    success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    warning: "bg-amber-50 text-amber-700 ring-amber-200",
    danger: "bg-rose-50 text-rose-700 ring-rose-200",
    info: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
