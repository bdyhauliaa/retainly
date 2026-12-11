export const rupiah = (value: number): string =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

export const compactRupiah = (value: number): string => {
  const amount = Number.isFinite(value) ? value : 0;
  if (amount >= 1_000_000_000) {
    return `Rp${(amount / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  }
  if (amount >= 1_000_000) {
    return `Rp${(amount / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  }
  if (amount >= 999_500) {
    return "Rp1,0 jt";
  }
  if (amount >= 1_000) {
    return `Rp${Math.round(amount / 1_000)} rb`;
  }
  return rupiah(amount);
};

export const percent = (value: number, digits = 1): string =>
  `${((Number.isFinite(value) ? value : 0) * 100)
    .toFixed(digits)
    .replace(".", ",")}%`;

export const numberId = (value: number): string =>
  new Intl.NumberFormat("id-ID").format(Number.isFinite(value) ? value : 0);

export const shortDate = (iso: string): string => {
  if (!iso) return "—";
  return new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const monthLabel = (month: string): string => {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString("id-ID", {
    month: "short",
    year: "2-digit",
  });
};

export const cohortLabel = (month: string): string => {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString("id-ID", {
    month: "short",
    year: "numeric",
  });
};
