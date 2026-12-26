# Kontrak AI JagaMargin

Untuk tim AI (Noval). Dokumen ini menjelaskan apa yang harus dipenuhi AI asli supaya backend dan layar tidak perlu diubah.

## Ringkasnya

- Backend hanya memakai interface `AI` di `src/server/ai/contract.ts`. Ada dua method: `bacaPengumuman` dan `jalankanAgen`.
- Implementasi sekarang: AI palsu di `src/server/ai/palsu.ts` (regex dan aturan tetap). Pakai sebagai contoh perilaku yang diharapkan.
- Layar dan service sudah jalan dengan AI palsu, jadi AI asli cukup mengganti isi kedua method.

## Cara mengganti implementasi

1. Buat `src/server/ai/asli.ts` berisi `buatAIAsli(): AI`. API key dibaca dari `process.env.AI_API_KEY`, hanya di server.
2. Daftarkan di `src/server/ai/index.ts`:

   ```ts
   export function getAI(): AI {
     ai ??= process.env.AI_API_KEY ? buatAIAsli() : buatAIPalsu();
     return ai;
   }
   ```

3. Jalankan test di `src/server/ai/palsu.test.ts` terhadap AI asli sebagai acuan (hasil bacaan ketiga teks contoh, urutan alat, usulan).

## Aturan yang tidak boleh dilanggar

- **AI tidak pernah mengubah harga.** Tidak ada alat untuk itu. Harga hanya berubah saat seller menekan Setujui.
- **Semua angka uang dari alat.** AI tidak menghitung untung, potongan, atau harga sendiri. AI hanya memilih opsi dari `bandingkan_opsi` dan menulis judul serta alasan.
- **Tanggal tidak ditebak.** Kalau pengumuman tidak menyebut tanggal, kolomnya `null`. Layar meminta seller mengisinya sendiri.
- **Kolom yang tidak disebut bernilai `null`.** Jangan isi dengan nilai kebiasaan.
- Teks judul dan alasan berbahasa Indonesia, menyapa seller dengan "kamu", pendek dan konkret (lihat contoh di bawah).

## `bacaPengumuman(input): Promise<HasilBacaan>`

- Input berisi `teks` (ditempel seller) atau `pdf` (`{ nama, data: Uint8Array }`, maksimal 5 MB, sudah diperiksa backend).
- Tidak menyimpan apa pun. Backend yang menyimpan pengumuman sesudah seller memeriksa.
- Kembalikan:
  - `teks`: teks yang dibaca. Untuk PDF, hasil ekstraksi teksnya. **Indeks `sorotan` dihitung terhadap `teks` ini**, karena layar periksa menampilkan `teks` dan memberi warna kuning pada sorotan.
  - `kolom`: 8 kolom (`marketplace`, `kategori`, `persenLama`, `persenBaru`, `tglDiumumkan`, `tglBerlaku`, `biayaTetap`, `batasMaksimal`). Persen sebagai angka (8 = 8%), rupiah bilangan bulat, tanggal `"YYYY-MM-DD"`.
  - `sorotan`: `{ mulai, selesai, kolom }` untuk tiap nilai yang ditemukan. `mulai` inklusif, `selesai` eksklusif. Tunjuk bagian nilainya saja, misalnya `"8%"`, bukan seluruh kalimat.
  - `bukanBiaya: true` kalau teks tidak memuat tarif atau potongan sama sekali. Backend lalu menampilkan "Ini sepertinya bukan pengumuman biaya." dan tidak menyimpan apa pun.
- Lempar `Error` kalau model tidak menjawab. Layar menampilkan "AI tidak menjawab. Coba lagi sebentar lagi."

AI palsu belum bisa membaca PDF: PDF tanpa teks dianggap berisi contoh "Lengkap".

### Contoh: teks "Lengkap"

Teks (dari `TEKS_CONTOH.lengkap` di `palsu.ts`):

```text
Kepada penjual Marketplace A,

Melalui pengumuman tanggal 1 Oktober 2026 ini, kami menyampaikan penyesuaian biaya administrasi yang berlaku mulai 1 Januari 2027.

Untuk kategori Fashion, biaya administrasi berubah dari 8% menjadi 15% dari harga jual. Biaya proses pesanan tetap Rp1.250 per pesanan.

Kategori lain tidak mengalami perubahan.
```

Hasil yang diharapkan:

```json
{
  "bukanBiaya": false,
  "kolom": {
    "marketplace": "Marketplace A",
    "kategori": "Fashion",
    "persenLama": 8,
    "persenBaru": 15,
    "tglDiumumkan": "2026-10-01",
    "tglBerlaku": "2027-01-01",
    "biayaTetap": 1250,
    "batasMaksimal": null
  },
  "sorotan": [
    { "mulai": 15, "selesai": 28, "kolom": "marketplace" },
    { "mulai": 58, "selesai": 72, "kolom": "tglDiumumkan" },
    { "mulai": 146, "selesai": 160, "kolom": "tglBerlaku" },
    { "mulai": 178, "selesai": 185, "kolom": "kategori" },
    { "mulai": 219, "selesai": 221, "kolom": "persenLama" },
    { "mulai": 230, "selesai": 233, "kolom": "persenBaru" },
    { "mulai": 278, "selesai": 285, "kolom": "biayaTetap" }
  ]
}
```

Sorotan berturut-turut menunjuk "Marketplace A", "1 Oktober 2026", "1 Januari 2027", "Fashion", "8%", "15%", "Rp1.250" (`\n` dihitung satu karakter).

Teks "Tanpa tanggal": kolom sama, tetapi `tglDiumumkan` dan `tglBerlaku` `null`. Teks "Bukan soal biaya": `bukanBiaya: true`, semua kolom `null`, sorotan kosong.

## `jalankanAgen(konteks, alat): Promise<void>`

Agen memanggil enam alat, **berurutan**, lalu berhenti sesudah `buat_usulan`:

| Urutan | Alat | Input | Isi hasil |
|---|---|---|---|
| 1 | `simpan_tarif()` | – | `{ tarif }` tarif yang sudah diperiksa seller |
| 2 | `cek_jeda_pemberitahuan()` | – | `{ hari, memenuhiTigaBulan }` |
| 3 | `ambil_produk_terdampak()` | – | `{ kategori, terdampak: Produk[], totalProduk }` |
| 4 | `hitung_dampak()` | – | `{ persenLama, persenBaru, dampak: [{ produkId, nama, untungLama, untungBaru, rugi }], jumlahRugi }` |
| 5 | `bandingkan_opsi({ produkIds })` | id produk yang `rugi` dari langkah 4 (boleh `[]`) | `{ perProduk: [{ produkId, nama, untungBaruSekarang, opsi: OpsiHarga[] }] }` |
| 6 | `buat_usulan({ usulan })` | satu `PilihanUsulan` per produk rugi (boleh `[]`) | `{ usulan: UsulanHarga[] }` |

- Backend sudah mengikat toko, pengumuman, dan analisis ke alat. AI tidak perlu (dan tidak bisa) memilih toko lain.
- **Backend mencatat setiap panggilan alat ke LOG_AGEN** (status berjalan/selesai/gagal, ringkasan, hasil). AI tidak menulis log sendiri.
- Alat melempar error kalau dipanggil di luar urutan atau dengan data tidak sah.
- `PilihanUsulan.hargaBaru` dan `isiPaketBaru` diambil dari salah satu opsi `tersedia: true` di `bandingkan_opsi`. AI palsu memilih opsi dengan `untungBaru` tertinggi.
- `buat_usulan` menghitung ulang opsi tiap produk dengan `opsiHarga` (`src/domain/opsi.ts`) dari harga produk sekarang dan tarif langkah 1, lalu **menolak seluruh panggilan** (lempar `Error`, tidak ada usulan yang disimpan) kalau satu pilihan tidak cocok:
  - opsi dengan `jenisOpsi` itu harus `tersedia: true` (jadi `kurangi_promo` selalu ditolak sekarang);
  - `isiPaketBaru` harus sama dengan opsi;
  - `naik_harga` dan `paket`: `hargaBaru` ≥ `hargaBaru` opsi (boleh dibulatkan ke atas, tidak boleh lebih murah);
  - `berhenti_jual`: `hargaBaru` dan `isiPaketBaru` sama dengan harga dan isi paket produk sekarang.
- Kalau tidak ada produk rugi, tetap panggil `bandingkan_opsi({ produkIds: [] })` dan `buat_usulan({ usulan: [] })`.

### Melanjutkan dari langkah yang gagal

- Kalau model tidak menjawab, lempar `Error`. Backend menandai langkah yang sedang berjalan `"gagal"` dan layar menampilkan "Coba lagi langkah N".
- Saat seller menekan tombol itu, backend memanggil `jalankanAgen` lagi dengan `konteks.selesai` berisi hasil langkah yang sudah selesai, misalnya `{ simpan_tarif: ..., cek_jeda_pemberitahuan: ..., ambil_produk_terdampak: ... }`.
- Agen **melewati** alat yang sudah ada di `konteks.selesai`, memakai hasilnya sebagai bahan, dan mulai dari alat pertama yang belum ada.

Untuk menguji layar error dengan AI palsu: isi `AI_PALSU_GAGAL_LANGKAH=4` di `.env`. AI palsu gagal sekali tepat sebelum langkah 4, lalu berhasil saat dicoba lagi (sekali per proses server).

### Judul dan alasan usulan

Contoh dari spec (AI asli boleh menulis kalimat lain dengan gaya yang sama, tetapi angkanya harus dari hasil alat):

| Opsi | Judul | Alasan |
|---|---|---|
| `naik_harga` | "Naikkan harga celana chino" | "Dengan harga lama, tiap pesanan rugi Rp2.500. Naik Rp7.000 cukup untuk mendekati untung semula." |
| `paket` | "Jual kaus kaki dalam paket isi 3" | "Biaya proses Rp1.250 terlalu besar untuk satu pasang. Dalam paket, biaya itu hanya kena sekali." |
| `naik_harga` | "Naikkan harga kaos polos katun" | "Dengan harga lama, tiap pesanan rugi Rp250. Naik Rp3.000 membuat produk ini untung lagi." |
| `berhenti_jual` | "Berhenti jual <nama>" | "Semua pilihan lain masih rugi. Dengan berhenti jual, produk ini tidak menambah rugi." |

Format rupiah: `Rp` tanpa spasi, titik pemisah ribuan (`formatRupiah` di `src/domain/format.ts`).
