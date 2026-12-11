const SEGMENT_STYLES: Record<string, { pill: string; dot: string }> = {
  Champions: { pill: "bg-[#E7F0DF] text-[#2F6B47]", dot: "#2F6B47" },
  Loyal: { pill: "bg-[#E3EBDD] text-[#2F5D45]", dot: "#2F5D45" },
  Potential: { pill: "bg-[#E9EFDF] text-[#5F7A45]", dot: "#5F7A45" },
  New: { pill: "bg-[#E4EDE3] text-slateblue", dot: "#4E6B57" },
  "At Risk": { pill: "bg-[#F8E9DA] text-[#A65A1F]", dot: "#A65A1F" },
  Hibernating: { pill: "bg-[#E7E6DE] text-[#58645A]", dot: "#58645A" },
};

const CHURN_STYLES: Record<string, { pill: string; dot: string }> = {
  active: { pill: "bg-[#E7F0DF] text-[#2F6B47]", dot: "#2F6B47" },
  "at-risk": { pill: "bg-[#F8E9DA] text-[#A65A1F]", dot: "#A65A1F" },
  churn: { pill: "bg-[#F7E3E1] text-[#B42318]", dot: "#B42318" },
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
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${style.pill}`}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: style.dot }} />
      {segment}
    </span>
  );
}

export function ChurnBadge({ status }: { status: string }) {
  const style = CHURN_STYLES[status] ?? CHURN_STYLES.active;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${style.pill}`}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: style.dot }} />
      {CHURN_LABEL[status] ?? status}
    </span>
  );
}
