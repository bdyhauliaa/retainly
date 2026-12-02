export interface RecommendationRule {
  segment: string;
  title: string;
  action: string;
  channel: string;
  template: string;
  priority: number;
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

export const renderTemplate = (
  template: string,
  customer: { name?: string | null; segment?: string }
): string =>
  template
    .replace(/\{nama\}/g, customer.name?.trim() || "Kak")
    .replace(/\{toko\}/g, "kami")
    .replace(/\{kategori\}/g, "produk favorit Kakak");
