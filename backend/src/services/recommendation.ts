export interface RecommendationContent {
  title: string;
  action: string;
  channel: string;
  template: string;
  priority: number;
}

export interface RecommendationRule extends RecommendationContent {
  segment: string;
}

export const RECOMMENDATION_RULES: RecommendationRule[] = [
  {
    segment: "Champions",
    title: "Pertahankan pelanggan terbaik",
    action:
      "Kirim apresiasi, minta ulasan, dan beri akses awal produk baru sebelum dipublikasikan.",
    channel: "WhatsApp",
    template:
      "Hai {nama}, terima kasih sudah jadi pelanggan setia kami. Koleksi terbaru baru saja rilis dan Kakak kami beri kesempatan mencobanya lebih dulu. Ada hadiah kecil untuk pesanan berikutnya.",
    priority: 1,
  },
  {
    segment: "Loyal",
    title: "Naikkan nilai belanja",
    action:
      "Tawarkan produk pelengkap dari kategori yang paling sering dibeli pelanggan ini.",
    channel: "WhatsApp",
    template:
      "Hai {nama}, karena Kakak sering beli {kategori}, kami siapkan rekomendasi yang cocok dipadukan. Mau kami kirimkan pilihannya?",
    priority: 2,
  },
  {
    segment: "Potential",
    title: "Dorong pembelian kedua",
    action:
      "Kirim pengingat ramah dan insentif ongkir dalam 48 jam setelah pembelian pertama.",
    channel: "WhatsApp",
    template:
      "Hai {nama}, terima kasih sudah belanja pertama di toko kami. Kalau mau lanjut, ongkir pesanan berikutnya kami tanggung khusus untuk Kakak selama 48 jam ke depan.",
    priority: 2,
  },
  {
    segment: "New",
    title: "Sambut pelanggan baru",
    action:
      "Kirim panduan produk dan insentif order kedua dalam 30 hari pertama.",
    channel: "WhatsApp",
    template:
      "Hai {nama}, selamat datang! Terima kasih sudah memilih kami. Ini panduan singkat produk yang Kakak beli, plus voucher untuk pesanan kedua.",
    priority: 1,
  },
  {
    segment: "At Risk",
    title: "Menangkan kembali pelanggan",
    action:
      "Kirim pesan win-back personal dengan tenggat 7 hari dan tawarkan diskon terbatas.",
    channel: "WhatsApp",
    template:
      "Hai {nama}, sudah lama kami tidak melihat Kakak. Kami simpan voucher khusus untuk Kakak, berlaku 7 hari. Mau kami bantu pilihkan produknya?",
    priority: 1,
  },
  {
    segment: "Hibernating",
    title: "Reaktivasi atau berhenti mengganggu",
    action:
      "Kirim satu pesan reaktivasi terakhir. Jika tidak direspons, keluarkan dari daftar kampanye.",
    channel: "WhatsApp",
    template:
      "Hai {nama}, ini pesan terakhir dari kami untuk sementara. Kalau masih tertarik, balas pesan ini dan kami kirimkan penawaran khusus. Terima kasih sudah pernah berbelanja.",
    priority: 3,
  },
];

export const CHURN_RECOMMENDATIONS: Record<
  "at-risk" | "churn",
  RecommendationContent
> = {
  "at-risk": {
    title: "Cegah churn pelanggan",
    action:
      "Kirim win-back personal sebelum pelanggan melewati ambang churn; tawarkan voucher dengan tenggat jelas.",
    channel: "WhatsApp",
    template:
      "Hai {nama}, kami melihat sudah lama tidak ada pesanan. Kami simpan voucher khusus untuk Kakak, berlaku 7 hari. Mau kami bantu pilihkan produknya?",
    priority: 1,
  },
  churn: {
    title: "Win-back terakhir",
    action:
      "Kirim satu penawaran reaktivasi terakhir; jika tidak direspons, keluarkan dari kampanye.",
    channel: "WhatsApp",
    template:
      "Hai {nama}, ini pesan terakhir dari kami untuk sementara. Kalau masih tertarik, balas pesan ini dan kami kirimkan penawaran khusus. Terima kasih sudah pernah berbelanja.",
    priority: 1,
  },
};

const FALLBACK_RECOMMENDATION: RecommendationContent = {
  title: "Pertahankan pelanggan",
  action: "Kirim penawaran yang relevan dan ajak pelanggan bertransaksi kembali.",
  channel: "WhatsApp",
  template: "Hai {nama}, ada penawaran khusus untuk Kakak. Mau kami kirimkan detailnya?",
  priority: 3,
};

/**
 * Status churn adalah sinyal yang lebih mendesak daripada label segmen.
 * Churn menang atas at-risk, at-risk menang atas aturan segmen.
 */
export function recommendationForCustomer(
  segmentRule: RecommendationContent | undefined,
  churnStatus: string
): RecommendationContent {
  if (churnStatus === "churn") return CHURN_RECOMMENDATIONS.churn;
  if (churnStatus === "at-risk") return CHURN_RECOMMENDATIONS["at-risk"];
  return segmentRule ?? FALLBACK_RECOMMENDATION;
}

export const renderTemplate = (
  template: string,
  customer: { name?: string | null; segment?: string }
): string =>
  template
    .replace(/\{nama\}/g, customer.name?.trim() || "Kak")
    .replace(/\{toko\}/g, "kami")
    .replace(/\{kategori\}/g, "produk favorit Kakak");
