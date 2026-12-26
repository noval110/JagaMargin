// Salinan TEKS_CONTOH di src/server/ai/palsu.ts (spec 5.5). Disalin supaya komponen klien
// tidak ikut membundel modul AI palsu. Ubah keduanya bersamaan.

export const CONTOH = [
  {
    label: "Lengkap",
    teks: "Kepada penjual Marketplace A,\n\nMelalui pengumuman tanggal 1 Oktober 2026 ini, kami menyampaikan penyesuaian biaya administrasi yang berlaku mulai 1 Januari 2027.\n\nUntuk kategori Fashion, biaya administrasi berubah dari 8% menjadi 15% dari harga jual. Biaya proses pesanan tetap Rp1.250 per pesanan.\n\nKategori lain tidak mengalami perubahan.",
  },
  {
    label: "Tanpa tanggal",
    teks: "Kepada penjual Marketplace A,\n\nKami menyampaikan penyesuaian biaya administrasi. Untuk kategori Fashion, biaya administrasi berubah dari 8% menjadi 15% dari harga jual. Biaya proses pesanan tetap Rp1.250 per pesanan.",
  },
  {
    label: "Bukan soal biaya",
    teks: "Selamat! Toko kamu terpilih mengikuti pelatihan foto produk gratis. Daftar sekarang karena kursinya terbatas.",
  },
] as const;
